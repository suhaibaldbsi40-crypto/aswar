// People worth knowing: the named hands a prince pays to ride with him, what each is good at, and the errands that towns and villages ask for.
import { DAY, MAP, TROOPS, PLACE, FOOD_PRICE, GOODS, GIDS, count, wages, addTroops, power, clamp, kindOf, span } from './data.js';
import { ITEMS, itemOf, itemKey, put, kitOf, isW, twoArms, worthOf } from './items.js';
const R = Math.random, D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), one = L => L[R() * L.length | 0];
export const PALS = 6, SKTOP = 7;
export const SKILLS = {
  smith: { n: 'الحدادة', d: 'بيصلّح العدّة وبيسنّها', ic: 'smith' }, sword: { n: 'السيف', d: 'ضربته أقوى بالسيوف والفؤوس', ic: 'sword' }, spear: { n: 'الرمح', d: 'ضربته أقوى بالرماح', ic: 'spear' }, bow: { n: 'الرماية', d: 'سهمه أقوى وأدق', ic: 'bow' },
  lead: { n: 'القيادة', d: 'جيشك بيكبر، وجماعته بيقاتلوا أحسن', ic: 'crown' }, build: { n: 'البناء بالحروب', d: 'أبراج الحصار ومدمّر الباب بيجهزوا أسرع', ic: 'keep' }, heal: { n: 'الطبّ', d: 'بيرجّع جرحى أكثر بعد المعركة', ic: 'heal' },
};
export const WHAT = { smith: l => `بيصلّح أسرع ${25 * l}%${l > 3 ? '، وبيعمل القطعة متقنة' : ''}`, sword: l => `ضربته أقوى ${5 * l}%`, spear: l => `ضربته أقوى ${5 * l}%`, bow: l => `سهمه أقوى ${6 * l}%`, lead: l => `الجيش +${3 * l}، وجماعته أقوى ${6 + 2 * l}%`, build: l => `بناء الحصار أسرع ${15 * l}%`, heal: l => `بيرجع ${5 * l}% زيادة من اللي وقعوا` };
export const POSTS = { inf: 'قائد المشاة', arc: 'قائد الرماة', cav: 'قائد الخيّالة' };
// trade, whose clothes he wears, skills, his two weapons and shield (-: none), a horse, and what he says of himself
const T = [
  ['حدّاد', 'guard', { smith: 3, sword: 1 }, 'mc2 - rn1', 0, 'محلّه انحرق بالحرب، وبدوّر على جيش يصلّح سلاحه. بيقول إن السيف المكسّر ذنب صاحبه.'],
  ['سيّاف', 'guard', { sword: 4 }, 'sw2 - kt3', 0, 'علّم أولاد أمير السيف 10 سنين، وطلع من القصر بعد ما غلب الأمير قدّام ضيوفه.'],
  ['سيّاف بسيفين', 'guard', { sword: 4 }, 'db2 - -', 0, 'كان يلعب بالسيفين بالأسواق ليضحّك الناس. اليوم ما حدا بيضحك لما يسحبهم.'],
  ['رمّاح', 'spear', { spear: 4 }, 'pk2 sw1 rn1', 0, 'وقف لحاله على جسر قريته ومنع الخيل يوم كامل. من وقتها ما بينام بدون رمحه.'],
  ['صاحب رمح السيف', 'guard', { spear: 3, sword: 1 }, 'gv2 - -', 0, 'سلاحه أطول منه. تعلّمه من رحّالة مرّ على بلده وما رجع حدا شافه.'],
  ['قائد قديم', 'guard', { lead: 4, sword: 1 }, 'sw2 - kt3', 1, 'قاد 300 رجل وخسر معركة وحدة. بدّه جيش جديد ليصلّح غلطته.'],
  ['بنّاء حصار', 'spear', { build: 4, smith: 1 }, 'ax1 - rn1', 0, 'بنى نص أسوار البلاد، وبعرف وين كل سور بيوقع.'],
  ['نجّار قلاع', 'archer', { build: 2, bow: 2 }, 'bw1 ax1 -', 0, 'بيعمل البرج والقوس من نفس الشجرة. ما بيحب الحكي وقت الشغل.'],
  ['صيّاد جبال', 'marks', { bow: 4 }, 'bw2 sw1 -', 0, 'بيصيد الغزال من قبل ما الغزال يشوفه. زهق من الغزلان.'],
  ['حكيم', 'archer', { heal: 4 }, 'sw1 - bk1', 0, 'داوى جنود الطرفين بنفس الخيمة، فطردوه الطرفين.'],
  ['فارس بدون أمير', 'rider', { spear: 2, sword: 2, lead: 1 }, 'lc3 sw2 rn1', 2, 'باع بيته واحتفظ بحصانه. بيقول إنه ربح.'],
  ['صانع أقواس', 'archer', { smith: 2, bow: 2 }, 'bw2 sw1 -', 0, 'أقواسه مع نص رماة البلاد. بدّه يشوفها بالمعركة بعينه.'],
];
export const TRADES = T.map(t => t[0]), STORY = T.map(t => t[5]);
const NAMES = ['سيف', 'عمران', 'صخر', 'ليث', 'جابر', 'هزّاع', 'مروان', 'عوّاد', 'بشير', 'طارق', 'فارس', 'نمر', 'حازم', 'كايد', 'ضاري', 'مازن', 'غسّان', 'رعد', 'أدهم', 'شاهين', 'عنان', 'برهان', 'زاهر', 'سنان', 'عقاب', 'مهنّد', 'نواف', 'هيثم', 'ياسر', 'قصيّ', 'بدر', 'تميم', 'جلال', 'خطّاب', 'ربيع', 'سعد', 'صقر', 'ظافر', 'عاصم', 'فوّاز'];
// everything a soldier of this kind wears, worn, as somebody's own things
export function kitWear(k, hs = 0) { const o = {}; for (const id of kitOf(k)) { const it = ITEMS[id]; if (isW(it.s)) { if (!o.w1) o.w1 = id + '.1'; else if (!o.w2) o.w2 = id + '.1'; } else if (!o[it.s]) o[it.s] = id + '.1'; } if (TROOPS[k].kind === 'cav' || hs) o.horse = hs > 1 ? 'hs3.1' : 'hs1.2'; return o; }
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
// never less than what his things would fetch, or men would be hired for their coats
const things = w => { const b = {}; for (const k in w || {}) put(b, w[k]); return worthOf(b); };
export const palCost = s => Math.round((40 + 42 * sum(s.sk) + things(s.wear) * 1.1) / 5) * 5, palWage = s => 1 + sum(s.sk);
export const needXp = l => 3 + l * 3;
// ---- errands. What is asked, in words
const li = n => n.startsWith('ال') ? 'لل' + n.slice(2) : 'لـ' + n; // the word for "to" joins the article
export function questText(o, P) {
  const at = P[o.at]?.name || '', to = P[o.to]?.name || ''; switch (o.k) {
    case 'guard': return { t: `احمِ القافلة ${li(to)}`, d: `قافلة ${at} رايحة على ${to}، وقطّاع الطرق عينهم عليها. ضلّك قريب منها لتوصل.`, h: 'إذا بعدت عنها بتوقف وبتستناك.' };
    case 'lend': return { t: `خد ${o.n} من جنودنا ودرّبهم`, d: `شباب ${at} بدهم خبرة. قاتل فيهم ${o.need === 1 ? 'معركة' : 'معركتين'} وافوز، ورجّعهم.`, h: 'ما بيدخلوا بحدّ جيشك ولا بأجورك. كل ما رجع منهم أكثر بتاخد أكثر.' };
    case 'gang': return { t: `خلّصنا من قطّاع الطرق`, d: `عصابة من ${o.n} قاعدة قريب من ${at} وبتسرق الناس.`, h: 'مكانهم معلّم على الخريطة.' };
    case 'food': return { t: `جيب ${o.n} أكل ${li(at)}`, d: `مخازن ${at} فضيت، والناس بدها أكل قبل ما يخلص الوقت.`, h: 'اشتريه من أي مكان وارجع سلّمه.' };
    case 'goods': return { t: `جيب ${o.n} ${GOODS[o.g].n} ${li(at)}`, d: `تجّار ${at} بدهم ${GOODS[o.g].n}، ومش ملاقيين.`, h: 'بتلاقيها بأسواق المدن والقرى.' };
    default: return { t: `وصّل رسالة ${li(to)}`, d: `رسالة من ${at} لازم توصل ${to}. ما حدا بيسأل شو فيها.`, h: 'بيكفي تقرّب على المكان.' };
  }
}
export const Folk = {
  // ---- the people in the inn: two or three at a time, others in their place after some days
  innOf(q) { if (q.type !== 'home' && q.type !== 'city') return null; const t = this.s.t; q.inn ??= []; q.inn = q.inn.filter(s => s.till > t); const n = q.type === 'city' ? 3 : 2; if (q.inn.length < n) { const used = new Set(); for (const x of this.P) for (const s of x.inn || []) used.add(s.n); for (const k in this.s.players) for (const s of this.s.players[k].caps || []) used.add(s.n); const free = NAMES.filter(x => !used.has(x)), have = q.inn.map(s => s.j); while (q.inn.length < n && free.length) { const j = R() * T.length | 0; if (have.includes(j)) continue; have.push(j); q.inn.push(this.newPal(j, free.splice(R() * free.length | 0, 1)[0], this.cul(q.id), t + DAY * (2.5 + R() * 3))); } } return q.inn; },
  newPal(j, n, c, till) { const [, role, sk, arms, hs] = T[j], k = kindOf(c, role), wear = kitWear(k, hs), [a, b, s] = arms.split(' '); wear.w1 = a + '.1'; if (b !== '-') wear.w2 = b + '.1'; else delete wear.w2; if (s !== '-') wear.shield = s + '.1'; else delete wear.shield; if (!hs) delete wear.horse; const S = { ...sk }, ks = Object.keys(S); if (R() < .4) S[one(ks)]++; if (R() < .25) { const x = one(Object.keys(SKILLS)); S[x] = (S[x] || 0) + 1; } return { id: this.id(), n, j, k, sk: S, xp: {}, wear, till }; },
  // people from before: a soldier who was raised to lead keeps his place, his things and his name
  oldPal(c) { if (c.sk) return; const o = TROOPS[c.k], base = kitWear(c.k), W = c.wear || {}, own = {}; const left = twoArms(W); for (const k in base) if (!isW(ITEMS[base[k].split('.')[0]].s)) own[k] = W[k] || base[k]; own.w1 = W.w1 || base.w1; if (W.w2 || base.w2) own.w2 = W.w2 || base.w2; for (const k in W) own[k] ??= W[k]; c.wear = own; c.sk = { lead: 2, [o.kind === 'arc' ? 'bow' : ['pike', 'reed', 'halb', 'lance'].includes(o.w[0]) ? 'spear' : 'sword']: o.tier }; c.xp = {}; c.post = o.kind; c.j = -1; return left; },
  palsUp(pl) { return (pl?.caps || []).filter(c => !c.led && !((c.hurt || 0) > this.s.t)); },
  best(pl, k) { return this.palsUp(pl).reduce((m, c) => Math.max(m, c.job && k !== 'smith' ? 0 : c.sk?.[k] || 0), 0); },
  palPay(pl) { return (pl?.caps || []).reduce((n, c) => n + (c.sk && !c.led ? palWage(c) : 0), 0); },
  practise(c, k, n = 1) { if (!c.sk || (c.sk[k] || 0) >= SKTOP) return 0; c.xp ??= {}; c.xp[k] = (c.xp[k] || 0) + n; const l = c.sk[k] || 0; if (c.xp[k] < needXp(l)) return 0; c.xp[k] = 0; c.sk[k] = l + 1; return 1; },
  // after a fight each has learnt at what he did
  palsFought(p, pl, won, down) { for (const c of pl.caps) { if (c.led) continue; if ((c.hurt || 0) > this.s.t && !down.includes(c.id)) continue; const w = [c.wear.w1, c.wear.w2].map(k => itemOf(k)?.s), up = []; const go = (k, n) => { if (this.practise(c, k, n)) up.push(SKILLS[k].n); }; if (w.some(s => s === 'pole' || s === 'glv')) go('spear', won ? 1 : .5); if (w.some(s => s === 'one' || s === 'great' || s === 'twin')) go('sword', won ? 1 : .5); if (w.includes('bow')) go('bow', won ? 1 : .5); if (c.post) go('lead', won ? 1 : .5); if (won && c.sk.heal) go('heal', 1); if (up.length) this.tellP(p.id, `${c.n} تحسّن: ${up.join(' و')}`, 'ok'); } },
  // ---- mending: broken to worn, worn to sound, and by a good smith to masterly. A town's smith does it at once and dearer
  fixCost(k, own) { const it = itemOf(k), nx = it && it.q < 3 ? itemOf(itemKey(it.id, it.md, it.q + 1)) : null; return nx ? Math.max(2, Math.ceil((nx.p - it.p) * (own ? .35 : .70))) : 0; },
  fixTime(c, k) { const it = itemOf(k); return DAY * (.25 + it.t * .3 + it.q * .2) / (1 + .25 * (c.sk.smith || 0)); },
  palTick(p, pl) { for (const c of pl.caps) if (c.job && c.job.t <= this.s.t) { const it = itemOf(c.job.k), nk = itemKey(it.id, it.md, it.q + 1); put(pl.bagI, nk); delete c.job; const up = this.practise(c, 'smith', 1); this.tellP(p.id, `${c.n} خلّص تصليح ${it.n}${up ? '، وصار أشطر بالحدادة' : ''}`, 'ok'); } },
  folkMsg(pid, pl, p, r, place, m, say) {
    const c = pl.caps.find(c => !c.led && c.id === (m.id | 0)); switch (m.t) {
      case 'pal': { const L = place && this.innOf(place), i = L ? L.findIndex(s => s.id === (m.id | 0)) : -1; if (i < 0) return say('راح. ما عاد بالخان'); const s = L[i], g = palCost(s); if (pl.caps.filter(c => !c.led).length >= PALS) return say(`معك ${PALS} رجال، وهاد الحد. اترك واحد أول`); if (r.gold < g) return say('المال ما بيكفي'); r.gold -= g; L.splice(i, 1); const post = ['inf', 'arc', 'cav'].find(x => !pl.caps.some(q => q.post === x) && x === (s.wear.horse ? 'cav' : itemOf(s.wear.w1)?.s === 'bow' ? 'arc' : 'inf')); pl.caps.push({ id: s.id, n: s.n, j: s.j, k: s.k, sk: s.sk, xp: {}, wear: s.wear, hurt: 0, post: s.sk.lead ? post || null : null }); say(`${s.n} انضمّ إلك`, 'ok'); break; }
      case 'post': { if (!c) return; const v = POSTS[m.v] ? m.v : null; for (const q of pl.caps) if (q.post === v) q.post = null; c.post = v; break; }
      case 'uncap': { if (!c) return; for (const k in c.wear) put(pl.bagI, c.wear[k]); if (c.job) put(pl.bagI, c.job.k); pl.caps.splice(pl.caps.indexOf(c), 1); say(`${c.n} راح بطريقه`); break; }
      case 'fix': { const it = itemOf(m.k); if (!it || it.q > 2 || !(Object.hasOwn(pl.bagI, m.k) && pl.bagI[m.k] > 0) || ['horse', 'bard'].includes(it.s)) return; if (m.id) { if (!c?.sk?.smith) return; if (c.job) return say(`${c.n} مشغول بقطعة ثانية`); if ((c.hurt || 0) > this.s.t) return say(`${c.n} مجروح هلأ`); if (it.q === 2 && c.sk.smith < 4) return say('ليعمل القطعة متقنة لازم توصل حدادته لـ4'); const g = this.fixCost(m.k, 1); if (r.gold < g) return say('المال ما بيكفي'); r.gold -= g; put(pl.bagI, m.k, -1); c.job = { k: m.k, t: this.s.t + this.fixTime(c, m.k), d: this.fixTime(c, m.k) }; } else { if (!place || place.type === 'village') return say('الحدّاد بالمدن والقلاع'); if (it.q > 1) return say('حدّاد السوق ما بيقدر يحسّنها أكثر. بدها حدّاد شاطر معك'); const g = this.fixCost(m.k, 0); if (r.gold < g) return say('المال ما بيكفي'); r.gold -= g; put(pl.bagI, m.k, -1); put(pl.bagI, itemKey(it.id, it.md, it.q + 1)); say(`${it.n} تصلّحت`, 'ok'); } break; }
      case 'quest': this.takeQuest(pl, p, r, place, m.id | 0, say); break;
      case 'qdone': { const o = pl.qs?.find(o => o.id === (m.id | 0)); if (o) this.handIn(pl, p, r, o, say); break; }
      case 'qdrop': { const o = pl.qs?.find(o => o.id === (m.id | 0)); if (o) this.endQuest(pl, p, o, 0, 'تركت المهمة'); break; }
    }
  },
  // ---- what each place asks for, changed every few days
  jobsOf(q, pid) {
    const t = this.s.t; q.jobs = (q.jobs || []).filter(o => o.till > t); if (!q.jobs.length && !((q.jobT || 0) > t) && !q.siege && !(q.burnt > t)) { q.jobT = t + DAY * (1.6 + R() * 1.6); const L = q.type === 'village' ? ['food', 'gang', 'guard', 'lend', 'letter', 'goods'] : q.type === 'castle' ? ['lend', 'letter', 'food', 'gang'] : ['guard', 'goods', 'letter', 'gang', 'lend']; for (let i = 0, n = R() < .45 ? 2 : 1; i < n && L.length; i++) { const o = this.newJob(q, L.splice(R() * L.length | 0, 1)[0]); if (o) q.jobs.push({ ...o, till: t + DAY * (2 + R() * 2) }); } }
    return q.jobs.filter(o => o.to === undefined || !pid || this.knows(pid, this.P[o.to]) || o.k === 'letter');
  },
  newJob(q, k) {
    const o = { id: this.id(), k, at: q.id, days: 4 }, far = (a, b, f) => this.P.filter(x => x !== q && D(x, q) > a && D(x, q) < b && (!f || f(x))); if (k === 'guard') { const L = far(130, 330, x => x.type !== 'castle' && !(x.burnt > this.s.t)); if (!L.length) return null; const x = one(L); return { ...o, to: x.id, gold: Math.round(45 + D(x, q) * .14), days: 4 }; }
    if (k === 'letter') { const L = far(160, 420); if (!L.length) return null; const x = one(L); return { ...o, to: x.id, gold: Math.round(12 + D(x, q) * .05), days: 3 }; } if (k === 'lend') { const n = 5 + (R() * 5 | 0); return { ...o, n, m: { [kindOf(this.cul(q.id), one(['levy', 'spear', 'archer']))]: n }, need: R() < .55 ? 1 : 2, gold: 24 + n * 6, days: 5 }; }
    if (k === 'gang') { const n = 7 + (R() * 8 | 0); return { ...o, n, gold: 22 + n * 3, days: 4 }; } if (k === 'food') { const n = 15 + (R() * 4 | 0) * 5; return { ...o, n, gold: Math.round(n * FOOD_PRICE.village * 1.5 + 22), days: 4 }; } const g = one(GIDS), n = 2 + (R() * 3 | 0); return { ...o, g, n, gold: Math.round(n * GOODS[g].p * 1.15 + 12), days: 5 };
  },
  // ---- blood: what a fight takes from the hero stays gone until he rests. Two minutes in a castle or a town from nothing to whole, half as fast while it is besieged, and very slowly anywhere else
  hpOf(pl) { return pl?.hp ?? 100; },
  healRate(p) { const q = p.in !== null ? this.P[p.in] : null; return !q || q.type === 'village' ? 100 / 800 : q.siege ? 100 / 240 : 100 / 120; },
  healBy(pl, p, s) { if (pl.hp === undefined || p.b || !(s > 0)) return; pl.hp += this.healRate(p) * s; if (pl.hp >= 100) { delete pl.hp; this.tellP(p.id, 'دمك كمل، ورجعت 100', 'ok'); } },
  rest(dt) { for (const pid of this.conns.keys()) { const pl = this.s.players[pid], p = this.partyOf(pid); if (pl && p) this.healBy(pl, p, dt); } },
  // how he comes out of it: as he stood at the end, or barely alive if he fell
  hurtBy(pl, R, rec, won) { if (rec.kind === 'arena') return; const h = rec.auto ? (won ? 100 : 40) : R.heroDown ? 15 : Math.max(15, Math.round((R.heroHp ?? 1) * 100)); const v = rec.auto ? Math.min(this.hpOf(pl), h) : h; if (v >= 100) delete pl.hp; else pl.hp = v; },
  loanN(p) { let n = 0; for (const k in p.loan || {}) n += p.loan[k]; return n; },
  own(p, k) { return Math.max(0, (p.troops[k] || 0) - (p.loan?.[k] || 0)); }, // his own men of a kind, not the borrowed
  fixLoan(p) { if (!p.loan) return; for (const k in p.loan) { if (p.loan[k] > (p.troops[k] || 0)) p.loan[k] = p.troops[k] || 0; if (!p.loan[k]) delete p.loan[k]; } if (!count(p.loan)) delete p.loan; },
  takeQuest(pl, p, r, q, id, say) {
    const i = q?.jobs?.findIndex(o => o.id === id) ?? -1; if (i < 0) return say('سبقك حدا عليها'); pl.qs ??= []; if (pl.qs.length >= 3) return say('معك 3 مهام. خلّص وحدة أول'); const o = q.jobs[i]; if (o.k === 'lend' && pl.qs.some(x => x.k === 'lend')) return say('معك جنود مستعارين من قبل. رجّعهم أول'); if (o.k === 'guard' && pl.qs.some(x => x.k === 'guard')) return say('معك قافلة تحميها هلأ');
    const x = { ...o, t: this.s.t + DAY * o.days }; delete x.till; if (o.k === 'lend') { addTroops(p.troops, o.m); p.loan = { ...o.m }; x.won = 0; } if (o.k === 'guard') { const v = this.P[o.to], c = this.party({ kind: 'caravan', realm: r.id, name: `قافلة ${q.name}`, x: q.x, z: q.z + 20, from: q.id, to: v.id, food: 99, cargo: { g: 12, f: 0 }, qst: pl.pid, troops: { [kindOf(this.cul(q.id), 'spear')]: 4, [kindOf(this.cul(q.id), 'archer')]: 2 } }); if (!this.go(c, v.x, v.z)) { delete this.s.parties[c.id]; return say('الطريق مقطوع هلأ'); } x.c = c.id; x.len = D(q, v); x.amb = 0; }
    if (o.k === 'gang') { const s = this.spot(q); if (!s) return say('ما لقينا أثر العصابة هلأ'); const b = this.party({ kind: 'bandit', realm: 'bandit', name: 'عصابة', x: s[0], z: s[1], food: 999, home: s, qst: pl.pid, troops: { levy: Math.ceil(o.n * .6), archer: Math.floor(o.n * .25), spear: Math.floor(o.n * .15) } }); x.c = b.id; x.x = s[0]; x.z = s[1]; }
    q.jobs.splice(i, 1); pl.qs.push(x); say(`قبلت المهمة: ${questText(x, this.P).t}`, 'ok');
  },
  spot(q, a = 55, b = 95) { for (let i = 0; i < 60; i++) { const t = R() * 6.283, d = a + R() * (b - a), x = q.x + Math.sin(t) * d, z = q.z + Math.cos(t) * d; if (x < 30 || z < 30 || x > MAP - 30 || z > MAP - 30 || !this.map.isOpen(x, z) || this.P.some(p => D(p, { x, z }) < 30) || !this.map.path(q.x, q.z, x, z)) continue; return [x, z]; } return null; },
  handIn(pl, p, r, o, say) {
    const q = this.P[o.at]; if (!q || (p.in !== q.id && !(p.in === null && D(p, q) < 30))) return say(`ارجع على ${q?.name || 'المكان'} أول`); if (o.k === 'food') { if (p.food < o.n + 1) return say(`بدهم ${o.n} أكل، ومعك ${Math.floor(p.food)}`); p.food -= o.n; q.food = Math.min(this.foodTop(q), q.food + o.n); this.endQuest(pl, p, o, 1); }
    else if (o.k === 'goods') { if (!((p.goods?.[o.g] || 0) >= o.n)) return say(`بدهم ${o.n} ${GOODS[o.g].n}، ومعك ${p.goods?.[o.g] || 0}`); p.goods[o.g] -= o.n; if (!p.goods[o.g]) delete p.goods[o.g]; this.endQuest(pl, p, o, 1); }
    else if (o.k === 'lend') { if (o.won < o.need) return say(`لسا لازم تفوز فيهم ${o.need - o.won === 1 ? 'معركة' : 'معركتين'}`); this.endQuest(pl, p, o, this.loanN(p) / o.n); }
  },
  // f: 0 failed, up to 1 for all of it
  endQuest(pl, p, o, f, why = '') {
    pl.qs = pl.qs.filter(x => x !== o); const r = this.realm(pl.realm), q = this.P[o.at], own = this.ownerOf(q); if (o.k === 'lend' && p.loan) { for (const k in p.loan) { const n = Math.min(p.loan[k], p.troops[k] || 0); if (n) addTroops(p.troops, { [k]: -n }); if (f > 0 && n && !q.siege) { const l = Math.min(n, PLACE[q.type].garr + 40 - count(q.gar || {})); if (q.gar && l > 0 && own) addTroops(q.gar, { [k]: l }); } if (p.rdy?.[k] > (p.troops[k] || 0)) p.rdy[k] = p.troops[k] || 0; } delete p.loan; }
    if (o.c && this.s.parties[o.c]) { const c = this.s.parties[o.c]; if (o.k === 'guard') { if (!c.b) this.removeParty(c.id); else delete c.qst; } else delete c.qst; }
    if (f > 0) { const g = Math.round(o.gold * f); r.gold += g; r.ren += 2 + (f >= 1 ? 1 : 0); if (own && own !== r.id) this.addRel(r.id, own, 4); if (q.owner === r.id) q.loy = Math.min(100, (q.loy ?? 60) + 6); let gift = ''; if (f >= 1 && (o.k === 'lend' || o.k === 'guard') && R() < .5) { const L = Object.keys(ITEMS).filter(k => ITEMS[k].t === 2 && !['horse', 'bard'].includes(ITEMS[k].s)), k = one(L) + '.1'; put(pl.bagI, k); gift = ` ومعها ${itemOf(k).n}`; } this.gainXp(p, 10); this.sendTo(pl.pid, { t: 'qend', ok: 1, k: o.k, x: questText(o, this.P).t, gold: g, gift }); } else { if (own && own !== r.id) this.addRel(r.id, own, -3); this.sendTo(pl.pid, { t: 'qend', ok: 0, k: o.k, x: questText(o, this.P).t, why }); }
  },
  questTick() {
    for (const pid in this.s.players) { const pl = this.s.players[pid], p = this.partyOf(pid); if (!p) continue; if (pl.caps?.some(c => c.job)) this.palTick(p, pl); if (!pl.qs?.length) continue; const on = this.conns.has(pid); for (const o of [...pl.qs]) {
      if (!on) { o.t += this.dq; continue; } if (o.t < this.s.t && !p.b) { this.endQuest(pl, p, o, 0, o.k === 'lend' ? 'الوقت خلص، والجنود رجعوا على بيوتهم' : 'الوقت خلص'); continue; }
      if (o.k === 'letter') { const v = this.P[o.to]; if (!p.b && (p.in === v.id || (p.in === null && D(p, v) < 32))) this.endQuest(pl, p, o, 1); } else if (o.k === 'lend') { if (!p.loan && !p.b) this.endQuest(pl, p, o, 0, 'ما ضلّ منهم حدا'); } else if (o.k === 'gang') { const b = this.s.parties[o.c]; if (!b) this.endQuest(pl, p, o, 0, 'حدا غيرك خلص منهم'); else { o.x = Math.round(b.x); o.z = Math.round(b.z); } }
      else if (o.k === 'guard') { const c = this.s.parties[o.c], v = this.P[o.to]; if (!c) { this.endQuest(pl, p, o, 0, 'القافلة انسرقت'); continue; } if (c.b) continue; o.x = Math.round(c.x); o.z = Math.round(c.z); const d = p.in !== null ? 999 : D(p, c); if (D(c, v) < 26) { this.endQuest(pl, p, o, 1); continue; } if (d > 85) { if (c.path) { c.path = null; if (!o.away) this.tellP(p.id, 'القافلة وقفت تستناك. قرّب عليها', 'no'); o.away = 1; } } else if (!c.path) { o.away = 0; this.go(c, v.x, v.z); }
        const gone = 1 - D(c, v) / o.len; if (d < 85 && o.amb < (o.len > 230 ? 2 : 1) && gone > [.28, .62][o.amb]) { o.amb++; let at = c; for (const n of c.path || []) if (Math.hypot(n[0] - c.x, n[1] - c.z) > 48) { at = { x: n[0], z: n[1] }; break; } const s = at === c ? this.spot(c, 34, 52) : this.spot(at, 0, 14) || this.spot(c, 34, 52); if (s) { const me = power(p.troops), n = clamp(Math.round((me * .42 + 5) / 1.25), 5, 26), b = this.party({ kind: 'bandit', realm: 'bandit', name: 'قطّاع طرق', x: s[0], z: s[1], food: 999, home: s, prey: c.id, troops: { levy: Math.ceil(n * .7), archer: Math.floor(n * .3) } }); this.go(b, c.x, c.z, { k: 'party', id: c.id, atk: 1 }); this.tellP(p.id, 'قطّاع طرق طالعين على القافلة!', 'war'); } } }
    } }
  },
  // a fight is over: borrowed men who fell, gangs beaten
  questFought(p, pl, won, R0, rec) {
    if (p.loan) { for (const k in p.loan) { const had = R0.start[k] || 0, lost = had - (p.troops[k] || 0); if (lost > 0 && had) { let n = 0; for (let i = 0, a = p.loan[k], b = had; i < lost; i++, b--) if (R() < (a - n) / b) n++; p.loan[k] -= n; } } this.fixLoan(p); }
    for (const o of [...(pl.qs || [])]) { if (o.k === 'lend' && won && p.loan) { o.won++; if (o.won === o.need) this.tellP(p.id, `الجنود المستعارين أخدوا خبرتهم. رجّعهم على ${this.P[o.at].name}`, 'ok'); } if (o.k === 'gang' && won && rec.parts.some(q => q.party === o.c)) this.endQuest(pl, p, o, 1); }
  },
};
