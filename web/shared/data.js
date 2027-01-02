// Rules and numbers shared by the server and every client.
export const VERSION = 1;
export const scoutCost = d => Math.round((8 + d * .12) / 5) * 5 || 10; // a scout asks more the farther he is sent
export const DAY = 80;                 // seconds of real time in one game day
export const MAP = 1200;               // campaign map is MAP x MAP
export const SEA = 0;
export const MAX_FIELD = 55;           // soldiers per side on the field at once; the rest arrive as reinforcements
export const TICK = 20;                // battle steps per second

// kind: inf | arc | cav
export const TROOPS = {
  levy:   { skill: 0.12, name: 'مجنّد', many: 'مجنّدين', kind: 'inf', hp: 45, dmg: 15, arm: .05, blk: .08, spd: 4.5, reach: 2.1, gap: 1.7, wage: 1, cost: 12, pow: 1, tier: 1, model: 'levy', w: ['pike'], up: ['spear', 'archer'] },
  spear:  { skill: 0.34, name: 'رمّاح', many: 'رمّاحين', kind: 'inf', hp: 62, dmg: 19, arm: .18, blk: .30, spd: 4.4, reach: 2.4, gap: 1.6, wage: 2, cost: 35, pow: 1.9, tier: 2, model: 'spear', w: ['pike', 'round'], up: ['guard', 'rider'], cavx: 1.7 },
  guard:  { skill: 0.58, name: 'حارس', many: 'حرّاس', kind: 'inf', hp: 84, dmg: 27, arm: .36, blk: .42, spd: 4.2, reach: 1.75, gap: 1.35, wage: 4, cost: 85, pow: 3.4, tier: 3, model: 'guard', w: ['sword', 'kite'], up: ['knight'] },
  archer: { skill: 0.18, name: 'رامي', many: 'رماة', kind: 'arc', hp: 42, dmg: 12, arm: .06, blk: .05, spd: 4.7, reach: 1.6, gap: 1.5, wage: 2, cost: 40, pow: 2, tier: 2, model: 'archer', w: ['bow', 'quiver'], shot: 23, rate: 4.2, err: .030, up: ['marks'] },
  marks:  { skill: 0.34, name: 'قنّاص', many: 'قنّاصة', kind: 'arc', hp: 56, dmg: 18, arm: .20, blk: .10, spd: 4.6, reach: 1.6, gap: 1.4, wage: 4, cost: 95, pow: 3.4, tier: 3, model: 'marks', w: ['bow', 'quiver'], shot: 33, rate: 3.5, err: .018, up: [] },
  rider:  { skill: 0.45, name: 'خيّال', many: 'خيّالة', kind: 'cav', hp: 66, dmg: 24, arm: .20, blk: .28, spd: 9.6, reach: 2.6, gap: 1.6, wage: 5, cost: 110, pow: 3.8, tier: 3, model: 'rider', w: ['lance', 'round'], horse: 90, up: ['knight'] },
  knight: { skill: 0.74, name: 'فارس مدرّع', many: 'فرسان مدرّعين', kind: 'cav', hp: 100, dmg: 36, arm: .46, blk: .42, spd: 8.8, reach: 2.7, gap: 1.5, wage: 9, cost: 260, pow: 7, tier: 4, model: 'knight', w: ['lance', 'kite'], horse: 140, war: 1, up: [] },
};
export const ROLES = Object.keys(TROOPS); for (const k of ROLES) TROOPS[k].role = k;
// ---- five peoples. A place raises the soldiers of its own land; bandits and drifters keep the plain kinds above.
// w: weapon and shield. ap: how much armour the blow goes through, brk: how hard it is on shields, jav: spears to throw first
// the players' characters, ten as there are ten seats in a world. A real player takes one at the start and keeps it; nobody else in that world can have it. LOOK_OF: which ones suit each people, best first
export const LOOKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], LOOK_OF = { r: [5, 6, 10], j: [3, 9], b: [4, 7], s: [2, 8], m: [1, 7] };
// the five kingdoms. n: the people, k: the kingdom, best: what it is known for, own: what its king himself gains
export const CULS = {
  r: { n: 'العرب', k: 'مملكة العرب', best: 'الخيول العربية', d: 'أسرع خيل بين الممالك، وخيّالة بتوظّفهم على طول من مدنك', own: 'حصانك أسرع 8%، وجيشك على الخريطة أسرع 12%، وضربتك بالسيف أقوى 12%، وقوافلك بتربح 20% زيادة', c: [.93, .74, .42] },
  j: { n: 'المغول', k: 'مملكة المغول', best: 'كثرة الجنود', d: 'أكبر جيوش وأرخص جنود، ورماة بيرموا وهم راكبين', own: 'جيشك بيوسع 40% جنود زيادة، وجنودك أرخص وأجرهم أقل 30%', c: [.50, .74, .95] },
  b: { n: 'البيزنطيين', k: 'مملكة البيزنطيين', best: 'الدروع', d: 'أقوى دروع وأكبر تروس، ومزاريق قبل الاشتباك', own: 'درعك بيحميك 10% زيادة، وأبواب مدنك أقوى 40%', c: [.80, .58, .92] },
  s: { n: 'الفايكنغ', k: 'مملكة الفايكنغ', best: 'التروس والفؤوس', d: 'جدار تروس مدوّرة، وفؤوس ثقيلة بتهزّ اللي ورا الترس', own: 'ضرباتك على التروس أقوى مرّة ونص، والغزوة بتجيب ضعف البضاعة', c: [.72, .86, .98] },
  m: { n: 'الإنجليز', k: 'مملكة الإنجليز', best: 'القوس الطويل', d: 'أبعد وأدق رمية، وفرسان مدرّعين', own: 'سهمك أقوى 12%، ومدنك بتدخّل 10% زيادة', c: [.98, .52, .46] },
};
const PEOPLE = {
  r: {
    levy: { name: 'بدوي', many: 'بدو', hp: 42, spd: 4.8, d: 'رخيص وسريع، برمح بدون ترس' },
    spear: { name: 'حامل القنا', many: 'حملة القنا', w: ['reed', 'buck'], hp: 64, arm: .18, dmg: 20, reach: 2.7, spd: 4.8, d: 'رمح قصب طويل جداً وترس صغير، قوي ضد الخيل' },
    guard: { name: 'سيّاف', many: 'سيّافة', w: ['sabre', 'round'], hp: 90, dmg: 30, arm: .33, spd: 4.8, gap: .96, skill: .76, cost: 90, d: 'سيف معقوف وترس، ضرباته سريعة وحادّة' },
    archer: { name: 'رامي البادية', many: 'رماة البادية', spd: 5.1, hp: 42, shot: 25, rate: 3.9, d: 'قوس خفيف وحركة سريعة' },
    marks: { name: 'رامي النخبة', many: 'رماة النخبة', hp: 62, arm: .25, spd: 5.0, shot: 35, rate: 3.2, d: 'قوس مركّب، وسيف حادّ لما يقرّب العدو' },
    rider: { name: 'خيّال البادية', many: 'خيّالة البادية', w: ['lance', 'buck'], foot: 'sabre', hp: 67, dmg: 25, arm: .18, spd: 11.4, horse: 110, cost: 80, wage: 4, pow: 3.7, d: 'أسرع خيّال بين كل الممالك، وبتوظّفه على طول من مدنك' },
    knight: { name: 'فارس العرب', many: 'فرسان العرب', w: ['lance', 'round'], foot: 'sabre', hp: 98, dmg: 40, arm: .42, spd: 10.6, horse: 145, war: 0, cost: 235, pow: 7.1, skill: .80, d: 'درع حراشف وحصان أصيل سريع، وأخطر واحد بالسيف' },
  },
  s: {
    levy: { name: 'مزارع بفأس', many: 'مزارعين بفؤوس', w: ['axe', 'buck'], hp: 48, dmg: 17, blk: .16, reach: 1.7, d: 'فأس وترس صغير، رخيص وضربته قوية', brk: 1.5 },
    spear: { name: 'حامل الترس', many: 'حملة التروس', w: ['axe', 'round'], hp: 68, dmg: 21, arm: .23, blk: .42, reach: 1.75, gap: 1.5, spd: 4.2, brk: 1.7, cavx: 1.4, d: 'فأس وترس مدوّر كبير، صفّهم زي الحيط قدّام السهام والخيل' },
    guard: { name: 'صاحب الفأس الكبيرة', many: 'أصحاب الفؤوس الكبيرة', w: ['axe2'], hp: 90, dmg: 38, arm: .34, reach: 2.05, gap: 1.72, spd: 4.2, brk: 2.4, cavx: 1.35, d: 'فأس بإيدين الاثنتين، بيهزّ ماسك الترس، بس بدون ترس' },
    archer: { name: 'صيّاد', many: 'صيّادين', hp: 46, shot: 24, d: 'قوس صيد وفرو سميك' },
    marks: { name: 'رامي السفن', many: 'رماة السفن', hp: 62, arm: .24, spd: 4.4, d: 'قوس قوي ودرع زرد' },
    rider: { name: 'خيّال الشمال', many: 'خيّالة الشمال', w: ['lance', 'round'], foot: 'axe', hp: 72, arm: .24, spd: 8.8, horse: 100, up: [], d: 'خيّال متين، بس حصانه أبطأ' },
    knight: { name: 'محارب الدبّ', many: 'محاربين الدبّ', kind: 'inf', w: ['axe', 'round'], hp: 118, dmg: 35, arm: .45, blk: .5, spd: 4.1, reach: 1.8, gap: 1.35, horse: 0, war: 0, brk: 2, skill: .8, cost: 215, wage: 8, pow: 6.1, d: 'أقوى جندي على رجليه، بترس وفأس بتهزّ التروس' },
  },
  j: {
    levy: { name: 'راعي السهوب', many: 'رعاة السهوب', hp: 44, spd: 4.7, d: 'رمح بدون ترس، رخيص' },
    spear: { name: 'رمّاح السهوب', many: 'رمّاحين السهوب', w: ['pike', 'buck'], hp: 60, dmg: 19, arm: .19, spd: 4.6, d: 'رمح وترس صغير، قوي ضد الخيل' },
    guard: { name: 'حارس الخان', many: 'حرّاس الخان', w: ['sabre', 'buck'], hp: 80, dmg: 26, arm: .31, spd: 4.6, gap: 1.1, d: 'سيف معقوف ودرع مرصوص من جلد وحديد' },
    archer: { name: 'رامي السهوب', many: 'رماة السهوب', hp: 42, shot: 23, rate: 3.9, err: .029, spd: 4.8, d: 'قوس مركّب قصير، سريع وقوي' },
    marks: { name: 'خيّال رامي', many: 'خيّالة رماة', kind: 'cav', hp: 58, dmg: 22, arm: .17, spd: 10.4, shot: 23, rate: 3.0, err: .034, horse: 90, gap: 1.4, cost: 115, pow: 4.2, d: 'بيرمي وهو راكض وبيبعد قبل ما توصله. أخطر سلاح عند المغول' },
    rider: { name: 'خيّال السهوب', many: 'خيّالة السهوب', w: ['lance', 'buck'], foot: 'sabre', hp: 64, dmg: 24, arm: .19, spd: 10.4, horse: 95, d: 'خيّال خفيف ورخيص' },
    knight: { name: 'فارس الخان', many: 'فرسان الخان', w: ['lance', 'buck'], foot: 'sabre', hp: 94, dmg: 36, arm: .40, spd: 9.8, horse: 130, war: 0, cost: 250, pow: 6.9, d: 'درع صفائح مرصوصة وحصان بيتحمّل' },
  },
  m: {
    levy: { name: 'فلّاح', many: 'فلّاحين', d: 'رخيص، بيتدرّب بسرعة' },
    spear: { name: 'رمّاح', many: 'رمّاحين', w: ['pike', 'kite'], hp: 66, dmg: 20, arm: .22, d: 'رمح وترس طويل، قوي ضد الخيل' },
    guard: { name: 'رجل السلاح', many: 'رجال السلاح', w: ['sword', 'kite'], hp: 90, dmg: 28, arm: .39, d: 'سيف وترس طويل ودرع زرد، متوازن' },
    archer: { name: 'رامي القرية', many: 'رماة القرية', shot: 25, err: .024, d: 'قوس دقيق من بعيد' },
    marks: { name: 'رامي القوس الطويل', many: 'رماة القوس الطويل', w: ['long', 'quiver'], shot: 40, rate: 3.9, err: .013, arm: .18, ap: .15, d: 'أبعد وأدق وأقوى رمية بين كل الممالك' },
    rider: { name: 'خيّال', many: 'خيّالة', w: ['lance', 'kite'], d: 'رمح وترس على حصان قوي' },
    knight: { name: 'فارس إنجليزي', many: 'فرسان إنجليز', dmg: 42, arm: .48, cost: 270, pow: 7.2, d: 'خوذة مقفولة وحصان مدرّع، أقوى ضربة هجوم' },
  },
  b: {
    levy: { name: 'مجنّد الثغور', many: 'مجنّدين الثغور', jav: 1, jd: 17, d: 'بيرمي مزراق وبعدها بيقاتل برمح' },
    spear: { name: 'رمّاح الصفّ', many: 'رمّاحين الصفّ', w: ['pike', 'oval'], hp: 64, arm: .27, blk: .38, jav: 2, jd: 24, spd: 4.2, d: 'ترس كبير ودرع أقوى من غيره، وبيرمي مزراقين أول' },
    guard: { name: 'جندي الصفائح', many: 'جنود الصفائح', w: ['mace', 'oval'], hp: 92, dmg: 25, arm: .47, blk: .46, spd: 4.0, gap: 1.42, ap: .45, d: 'أقوى درع بين المشاة، ودبّوس بيكسر دروع غيره' },
    archer: { name: 'قوّاس', many: 'قوّاسين', shot: 21, rate: 3.4, arm: .10, d: 'قوس قصير ورمي سريع' },
    marks: { name: 'نشّاب القيصر', many: 'نشّابين القيصر', w: ['xbow', 'bolts'], hp: 66, arm: .34, shot: 40, rate: 6.5, err: .016, spd: 4.2, ap: .4, d: 'نشّاب ثقيل بيخرق الدرع، تعبايته بطيئة' },
    rider: { name: 'خيّال الثغور', many: 'خيّالة الثغور', w: ['lance', 'oval'], foot: 'mace', hp: 72, arm: .30, spd: 9.0, horse: 110, d: 'رمح وترس بيضوي ودرع متين' },
    knight: { name: 'فارس الحديد', many: 'فرسان الحديد', w: ['lance', 'oval'], foot: 'mace', hp: 108, dmg: 35, arm: .58, spd: 8.0, horse: 175, cost: 285, pow: 7.6, d: 'هو وحصانه مغطّيين حديد. أثقل فارس وأبطأهم' },
  },
};
export const kindOf = (c, role) => c && PEOPLE[c] ? c + '_' + role : role;
for (const c in PEOPLE) for (const r of ROLES) { const T = TROOPS[c + '_' + r] = { ...TROOPS[r], ...PEOPLE[c][r], role: r, cul: c }; T.up = T.up.map(k => c + '_' + k); if (T.horse === 0) delete T.horse; }
// everybody alive has a hundred to lose. What tells a knight from a peasant is his armour, his arm and his skill, so toughness is told in armour. MIGHT: how hard a blow lands now
export const MIGHT = 1.9, ARROW = .56;
for (const k in TROOPS) { const T = TROOPS[k]; T.arm = Math.round(Math.max(0, Math.min(.8, 1 - (1 - T.arm) * 100 / (T.hp * MIGHT))) * 100) / 100; T.hp = 100; if (T.ap) T.ap = Math.round(T.ap * 60) / 100; if (T.shot) { T.shot = Math.round(T.shot * ARROW); T.rate *= 1.12; T.err *= 1.15; } }
for (const [k, d] of Object.entries({ m_marks: { shot: 5, arm: .05 }, m_archer: { shot: 5 }, m_spear: { arm: .12, dmg: 2 }, m_guard: { arm: .11, dmg: 3 }, m_levy: { arm: .05 }, m_rider: { arm: .06 }, m_knight: { arm: .02 }, j_marks: { arm: -.12, shot: -2 }, j_rider: { arm: -.12, dmg: -2 }, j_knight: { arm: -.10, dmg: -3 }, r_guard: { arm: -.02 }, r_rider: { arm: -.03, dmg: -1 }, r_knight: { arm: -.02 }, s_levy: { arm: .06, cavx: .2 }, s_guard: { arm: .12, cavx: .15 }, s_spear: { arm: .09, cavx: .15 }, s_knight: { arm: .06, cavx: .3 }, s_marks: { shot: 2 }, s_archer: { shot: 1 }, b_marks: { shot: 1 }, b_levy: { arm: .04 }, b_spear: { arm: .10, dmg: 2 }, b_guard: { arm: .03, dmg: 2 }, b_rider: { arm: .02 }, b_archer: { shot: 2 }, j_levy: { arm: -.05, dmg: -1 }, j_spear: { arm: -.10, dmg: -2, skill: -.06 }, j_guard: { arm: -.10, dmg: -2, skill: -.08 }, j_archer: { shot: -3, arm: -.04 } })) for (const q in d) TROOPS[k][q] = Math.round(((TROOPS[k][q] ?? 1) + d[q]) * 100) / 100;
// men are dear: what each kind costs to raise. The steppe has more men than anybody, and they ask for less
export const HORDE = c => c === 'j' ? 1.4 : 1;
for (const k in TROOPS) { const T = TROOPS[k], j = T.cul === 'j' ? .7 : 1; T.cost = Math.round(T.cost * 1.5 * j / 5) * 5; T.wage = Math.round(T.wage * j * 10) / 10; }
// what an army of each people is made of: light foot, heavy foot, bowmen, horsemen
export const SHAPE = { r: [.24, .16, .22, .38], s: [.38, .44, .16, .02], j: [.44, .12, .24, .20], b: [.30, .36, .22, .12], m: [.26, .20, .40, .14] };
// plain soldiers become the matching ones of a people: new armies, and worlds saved before the peoples came
export const ofPeople = (t, c) => { const o = {}; for (const k in t) { const q = ROLES.includes(k) ? kindOf(c, k) : k; o[q] = (o[q] || 0) + t[k]; } return o; };
export const HOMEC = ['m', 'b', 'j', 'r', 'b', 'r', 'm', 'j', 's', 'r'];
export const SEATS = { m: 0, b: 1, j: 2, r: 3, s: 8 }, SEATC = Object.fromEntries(Object.entries({ m: 0, b: 1, j: 2, r: 3, s: 8 }).map(([c, i]) => [i, c])); // which home is the seat of each kingdom
export const TIDS = Object.keys(TROOPS);
export const TIX = Object.fromEntries(TIDS.map((k, i) => [k, i]));
export const HERO_IX = 99;
export const SHIELD = { round: 95, buck: 75, kite: 150, oval: 125, board: 170, tower: 210 };

export const GEAR = {
  sword: { name: 'السيف', lv: [{ n: 'سيف قديم', v: 34 }, { n: 'سيف فولاذ', v: 44, cost: 450 }, { n: 'سيف دمشقي', v: 56, cost: 1400 }, { n: 'سيف الأمراء', v: 70, cost: 3600 }] },
  armor: { name: 'الدرع', lv: [{ n: 'زرد خفيف', v: .16 }, { n: 'زرد مزدوج', v: .28, cost: 500 }, { n: 'درع حراشف', v: .40, cost: 1600 }, { n: 'درع مذهّب', v: .52, cost: 4000 }] },
  bow:   { name: 'القوس', lv: [{ n: 'قوس صيد', v: 34 }, { n: 'قوس مركّب', v: 46, cost: 400 }, { n: 'قوس حرب', v: 60, cost: 1300 }, { n: 'قوس النسر', v: 76, cost: 3300 }] },
  horse: { name: 'الحصان', lv: [{ n: 'حصان ركوب', v: 100, s: 10.5 }, { n: 'حصان صحراء', v: 120, s: 11.8, cost: 600 }, { n: 'حصان حرب', v: 190, s: 11.4, cost: 1800 }, { n: 'أصيل', v: 210, s: 13, cost: 4200 }] },
};
export const HERO_HP = 100;

export const PLACE = {
  home:    { name: 'مدينة رئيسية', income: 150, pool: 10, poolRate: 3, cap: 0, foodMax: 160, garr: 40, wall: 1, r: 26 },
  city:    { name: 'مدينة', income: 230, pool: 12, poolRate: 3, cap: 30, foodMax: 150, garr: 60, wall: 1, r: 26 },
  castle:  { name: 'قلعة', income: 90, pool: 6, poolRate: 1.5, cap: 18, foodMax: 100, garr: 45, wall: 1, r: 20 },
  village: { name: 'قرية', income: 45, pool: 5, poolRate: 1.2, cap: 4, foodMax: 60, garr: 0, wall: 0, r: 15 },
};
export const BASE_CAP = 30;            // soldiers a lord can lead before he owns anything beyond his home
export const TAX = 20, LOY = 60;        // what people are used to paying (percent), and how they feel about a new world
// how prices go when people are unhappy: up to double
export const dear = l => 1 + Math.max(0, Math.min(1, (50 - l) / 42));
// a day and its night: H 0..1 from sunrise to sunrise. d: how far the sun has come, n: 0 by day, 1 in the night
export const dayOf = H => { H -= Math.floor(H); const s = (a, b) => { const t = clamp((H - a) / (b - a)); return t * t * (3 - 2 * t); }; return { d: H < .68 ? H / .68 : 0, n: H < .9 ? s(.62, .74) : 1 - s(.9, 1) }; };
// the ground a castle or town stands on. def: how much dearer it is to take; bld: how fast the besiegers build; eat: what they eat there; push: how fast towers and rams roll; shot: metres added to the defenders' bows
export const LAND = {
  hill: { n: 'على تلّة', d: 'الطلعة للسور بتبطّئ المهاجمين وأبراجهم، ورماة السور بيوصلوا أبعد', def: 1.2, push: .58, shot: 10 },
  water: { n: 'حواليها مي', d: 'خندق مي قدام السور بيبطّئ اللي بيقطعه. الطريق وممرات الأبراج بس ناشفة، والأبراج بتمشي أبطأ', def: 1.14, push: .72, shot: 3 },
  wood: { n: 'بالغابة', d: 'الشجر بيحمي المهاجمين من الأسهم، والخشب القريب بيسرّع بناء آلات الحصار', def: .94, bld: 1.3, shot: -9 },
  sand: { n: 'بالصحرا', d: 'المحاصِرين بياكلوا أكثر وآلاتهم بتتأخر، والرمل بيبطّئ شوي', def: 1.07, bld: .75, eat: 1.25, drag: .9, push: .9 },
  snow: { n: 'بالثلج', d: 'الثلج بيبطّئ الكل، والمحاصِرين بياكلوا أكثر', def: 1.05, eat: 1.15, drag: .84, push: .82 },
};
export const landK = (tr, k, z = 1) => { for (const t of tr || []) { const v = LAND[t]?.[k]; if (v !== undefined) z = k === 'shot' ? z + v : z * v; } return z; };
export const NIGHT = { see: .6, light: .76, walk: .92, sneak: .08, shot: .71, err: 1.3 }; // how far armies see each other, how much land they uncover, their pace, the men lost slipping through a siege, and the bows' reach and aim
export const ROAD = { walk: 1.3, camp: .9, rest: .5 }; // what an army eats: on the march, camped on the map, and resting inside a place
// the hour by the sun: it rises at five and goes down at seven
export const clockOf = H => { H -= Math.floor(H); const t = H < .68 ? 5 + H / .68 * 14 : (19 + (H - .68) / .32 * 10) % 24, h = Math.floor(t), m = t % 1 < .5 ? '00' : '30'; return { h: t, s: `${h % 12 || 12}:${m} ${h < 12 ? 'ص' : 'م'}`, n: t < 5 || t >= 19 ? 'ليل' : t < 11 ? 'صبح' : t < 15 ? 'ظهر' : t < 17.5 ? 'عصر' : 'مغرب' }; };
export const SHUTIN = { store: 3, bag: 1.5 }; // under siege food goes this many times as fast: what the place has laid in, and what an army inside carries
export const FOOD_PER_MAN = .28;       // food units one soldier eats in a day, before what a crowd wastes
export const TAXF = .6;                // how much of what a place could give reaches a player's treasury
export const FOOD_PRICE = { village: 2, city: 4, home: 3, castle: 6 };
export const FOOD_BAG = 60;            // plus one for every two soldiers
// what besiegers build, one thing at a time. t: seconds of work for thirty men
export const ENG = { lad: { n: 'أبراج الحصار', t: 34 }, ram: { n: 'مدمّر الباب', t: 32 }, cat: { n: 'المنجنيق', t: 30, max: 3, c: 80 }, bal: { n: 'السهم الكبير', t: 24, max: 2, c: 90 } };
// what those inside can build
export const DENG = { gate: { n: 'تقوية الباب', t: 20, max: 1, c: 40, d: 'الباب بيتحمّل مرّة ونص' }, bal: { n: 'السهم الكبير', t: 24, max: 2, c: 90, d: 'فوق أبراج الباب، وبيخرق صف كامل' }, cat: { n: 'المنجنيق', t: 30, max: 1, c: 80, d: 'بالساحة، وبيرمي على آلاتهم' } };
export const FIRSTMEN = { r: { levy: 4, rider: 2, archer: 2 }, s: { levy: 5, spear: 1, archer: 2 }, j: { levy: 8, archer: 4 }, b: { levy: 6, archer: 2 }, m: { levy: 5, archer: 3 } }; // who follows a new king
export const START = { gold: 250, food: 30, troops: { levy: 6, archer: 2 }, gar: { levy: 8, spear: 2, archer: 4 } };
export const HOMEGUARD = 12;           // the last men of a home city do not leave its walls
// who can be hired where. Seasoned men are never for hire: they are made from soldiers who have fought
export const hires = (type, mine, ally, c) => type === 'village' ? ['levy'] : type === 'castle' ? (mine || ally ? ['levy', 'spear', 'archer'] : []) : c === 'r' ? ['levy', 'spear', 'archer', 'rider'] : ['levy', 'spear', 'archer']; // the Arabs raise horsemen like others raise foot
export const drill = to => TROOPS[to].tier <= 2; // what a town can teach a man who has not fought

// two colours and a shield pattern for each realm
export const PALETTE = [
  [[.72, .13, .12], [.94, .82, .45]], [[.12, .28, .62], [.93, .90, .82]], [[.10, .42, .28], [.95, .84, .40]], [[.86, .60, .12], [.20, .13, .10]], [[.42, .16, .48], [.92, .84, .60]],
  [[.08, .42, .48], [.95, .93, .88]], [[.16, .16, .19], [.86, .26, .16]], [[.90, .87, .80], [.60, .10, .14]], [[.56, .30, .12], [.90, .80, .62]], [[.76, .32, .44], [.98, .92, .82]],
  [[.36, .48, .16], [.96, .92, .74]], [[.22, .34, .44], [.92, .66, .24]], [[.58, .52, .10], [.18, .20, .30]], [[.30, .10, .22], [.90, .70, .74]], [[.62, .62, .60], [.16, .30, .26]], [[.20, .24, .12], [.86, .50, .20]],
];
export const KINGC = { r: [[.08, .36, .22], [.95, .84, .40]], j: [[.10, .40, .72], [.94, .92, .84]], b: [[.42, .10, .44], [.94, .78, .36]], s: [[.15, .16, .20], [.86, .24, .14]], m: [[.74, .09, .10], [.95, .92, .84]] };
export const BANDIT_C = [[.34, .29, .24], [.52, .46, .36]];
export const FREE_C = [[.50, .47, .42], [.80, .76, .68]];

export const NAMES = {
  home: ['سَروان', 'المنارة', 'دار الغيم', 'عين الصقر', 'مرسى الريح', 'تلّ النجوم', 'بيت السنديان', 'الرُّبى', 'قصر الندى', 'واحة الهلال'],
  city: ['الجوهرة', 'برّ الشمال', 'ميناء الزمرّد', 'سوق الأربعاء', 'نهر الفضة', 'القنطرة'],
  castle: ['قلعة الذئب', 'قلعة الصخرة', 'حصن الرعد', 'قلعة الغراب', 'حصن الشوك', 'قلعة الحارس', 'حصن السدّ', 'قلعة الجمر', 'حصن الثلج', 'قلعة العقاب', 'حصن الملح', 'قلعة السراب'],
  village: ['زيتونة', 'العين', 'كرم العنب', 'التينة', 'البيدر', 'الطاحونة', 'السهل', 'المرج', 'الجسر', 'الوادي', 'النخلات', 'الحقل', 'الدالية', 'المعصرة', 'الرمّانة', 'السفح', 'البركة', 'الشجرة', 'المنحل', 'اللوزة', 'الينبوع', 'الصنوبر'],
  lord: ['الأمير رعد', 'الأميرة سَفانة', 'الأمير غسّان', 'الأمير لؤي', 'الأميرة ريما', 'الأمير شاهين', 'الأمير ضرغام', 'الأميرة هند', 'الأمير باسل', 'الأمير نوّار', 'الأمير عقاب', 'الأميرة لُجين', 'الأمير جسّار', 'الأميرة دانة'],
  king: { r: 'السلطان رعد', j: 'الخان تولون', b: 'القيصر ليونس', s: 'الملك هَلفار', m: 'الملك إدوِن' },
  bandit: ['قطّاع طرق', 'لصوص الوادي', 'عصابة الليل', 'ذئاب الطريق'],
};

// names of places in a new world, by the people of the land
export const TOWNS = {
  r: { home: ['واحة النخيل', 'عين الصقر', 'دار الهلال'], city: ['الجوهرة', 'سوق الأربعاء', 'القنطرة'], castle: ['قلعة الذئب', 'حصن الرعد', 'قلعة السراب', 'حصن الملح', 'قلعة الجمر'], village: ['زيتونة', 'النخلات', 'الينبوع', 'السهل', 'الوادي', 'البيدر', 'الرمّانة', 'المعصرة', 'الدالية', 'البركة'] },
  j: { home: ['أوردو تنغر', 'قرا بالِق'], city: ['ألتان نور', 'سوق خارا'], castle: ['حصن بورتا', 'حصن تيمغن', 'حصن نوغاي', 'حصن قرا'], village: ['آق دالا', 'بُورغال', 'تولا', 'سارِن', 'خِرلِن', 'أونغي', 'جارغال', 'مورِن'] },
  b: { home: ['ثيودورا', 'نيكاريا'], city: ['أفروسيا', 'ميناء كاليستا'], castle: ['حصن ليونيا', 'حصن أركادا', 'حصن فاروس', 'حصن دورِيا', 'حصن كاسترا'], village: ['أليسيا', 'ميلِتا', 'كورينا', 'سيرافِيا', 'بيترا', 'ليمنِيا', 'إيلاتِيا', 'زينا'] },
  s: { home: ['هالغارد'], city: ['سكارفيك'], castle: ['حصن أولفار', 'حصن تورهايم', 'حصن فالكن'], village: ['ستورفيك', 'هامَر', 'نوردال', 'إيسفِلت', 'غرونلي', 'بيورنفيك'] },
  m: { home: ['وِنفورد', 'ثورنبري'], city: ['إلدربورت', 'ميلبروك'], castle: ['قلعة هوكستون', 'قلعة ريدمور', 'قلعة أشكومب', 'قلعة غريفِل', 'قلعة ولبورن'], village: ['أوكلي', 'برامتون', 'فيرهيل', 'هازلمير', 'ثيستِلفورد', 'رايبورن', 'مارشفيلد', 'ويلوديل'] },
};
// things carried from town to town: cheap here, dear there
// what a man who earned it costs to promote, and whether he has to be given a horse
export const readyCost = (k, to) => { const c = Math.round((TROOPS[to].cost - TROOPS[k].cost) * .8 + 6) * .45; return Math.ceil(needsHorse(k, to) ? c * .5 : c); };
export const needsHorse = (k, to) => TROOPS[to].kind === 'cav' && TROOPS[k].kind !== 'cav';
export const GOODS = { salt: { n: 'ملح', p: 22 }, honey: { n: 'عسل', p: 34 }, oil: { n: 'زيت', p: 42 }, cloth: { n: 'قماش', p: 58 }, iron: { n: 'حديد', p: 76 }, spice: { n: 'بهارات', p: 120 }, fish: { n: 'سمك', p: 18 }, wood: { n: 'خشب', p: 20 }, wheat: { n: 'قمح', p: 16 }, wool: { n: 'صوف', p: 32 }, fur: { n: 'فرو', p: 70 } };
export const GIDS = Object.keys(GOODS);
export const PIT = [{ t: { levy: 1 }, g: 8, n: 'ضد مجنّد' }, { t: { spear: 1 }, g: 16, n: 'ضد رمّاح' }, { t: { guard: 1 }, g: 32, n: 'ضد حارس' }, { t: { guard: 3 }, g: 90, n: 'ضد ثلاثة حرّاس' }, { t: { guard: 3, spear: 3 }, m: { guard: 2, spear: 3 }, g: 70, n: 'فريق ضد فريق' }];
// how long is left, as people say it
export const span = s => { s = Math.max(1, Math.ceil(s)); if (s < 60) return s === 1 ? 'ثانية' : s === 2 ? 'ثانيتين' : s < 11 ? `${s} ثواني` : `${s} ثانية`; const m = Math.ceil(s / 60); return m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m < 11 ? `${m} دقايق` : `${m} دقيقة`; };
export const count = t => { let n = 0; for (const k in t) n += t[k]; return n; };
export const power = t => { let n = 0; for (const k in t) n += (TROOPS[k]?.pow || 0) * t[k]; return n; };
export const wages = t => { let n = 0; for (const k in t) n += TROOPS[k].wage * t[k]; return n; };
export const addTroops = (a, b, s = 1) => { for (const k in b) { a[k] = (a[k] || 0) + b[k] * s; if (a[k] <= 0) delete a[k]; } return a; };

// ---- deterministic noise: the same on every machine
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
export const fbm = (x, y, o = 4, s = 0) => { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += (noise(x, y, s + i * 31) * 2 - 1) * a; t += a; a *= .5; x *= 2.03; y *= 2.03; } return r / t; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
