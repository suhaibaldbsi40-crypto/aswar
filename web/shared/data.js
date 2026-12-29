// Rules and numbers shared by the server and every client.
export const VERSION = 1;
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
export const CULS = {
  r: { n: 'أهل الرمال', d: 'سريعين وخفاف. خيلهم أسرع خيل، وعندهم رماة على الخيل', c: [.93, .74, .42] },
  s: { n: 'أهل الثلج', d: 'فؤوس ثقيلة وتروس كبيرة. مشاتهم أقوى مشاة', c: [.72, .86, .98] },
  j: { n: 'أهل الجبل', d: 'حراب طويلة بتوقف الخيل، ونشّاب بيخرق الدروع', c: [.74, .74, .78] },
  m: { n: 'أهل المروج', d: 'فرسان مدرّعين ضربتهم أقوى ضربة، وأقواس طويلة', c: [.62, .84, .46] },
  b: { n: 'أهل البحر', d: 'بيرموا المزاريق قبل الاشتباك، ورماتهم أسرع رماة', c: [.42, .78, .84] },
};
const PEOPLE = {
  r: {
    levy: { name: 'راعي', many: 'رعاة', hp: 42, spd: 4.8, d: 'رخيص وسريع، برمح بدون ترس' },
    spear: { name: 'حامل القصبة', many: 'حملة القصب', w: ['reed', 'buck'], hp: 59, arm: .14, dmg: 19, reach: 2.7, spd: 4.8, d: 'رمح قصب طويل جداً وترس صغير، قوي ضد الخيل' },
    guard: { name: 'سيّاف الرمال', many: 'سيّافة الرمال', w: ['sabre', 'buck'], hp: 82, dmg: 25, arm: .28, spd: 4.8, gap: 1.05, skill: .66, d: 'سيف معقوف وضربات سريعة' },
    archer: { name: 'رامي الكثبان', many: 'رماة الكثبان', spd: 5.1, hp: 40, d: 'قوس خفيف وحركة سريعة' },
    marks: { name: 'خيّال رامي', many: 'خيّالة رماة', kind: 'cav', hp: 56, dmg: 20, arm: .14, spd: 10.6, shot: 22, rate: 3.0, err: .038, horse: 85, ammo: 13, gap: 1.4, cost: 110, pow: 3.7, d: 'بيرمي عن ظهر الحصان وبيبعد قبل ما توصله' },
    rider: { name: 'مُغير', many: 'مغيرين', w: ['lance', 'buck'], foot: 'sabre', hp: 62, dmg: 23, arm: .16, spd: 10.9, d: 'أسرع خيّال، برمح طويل' },
    knight: { name: 'فارس البادية', many: 'فرسان البادية', w: ['lance', 'round'], foot: 'sabre', hp: 90, dmg: 35, arm: .37, spd: 10.0, horse: 125, war: 0, cost: 245, pow: 6.7, d: 'درع حراشف وحصان أصيل سريع' },
  },
  s: {
    levy: { name: 'حطّاب', many: 'حطّابين', w: ['axe'], hp: 48, dmg: 17, reach: 1.7, d: 'فأس بدون ترس، رخيص وضربته قوية', brk: 1.5 },
    spear: { name: 'رمّاح الجليد', many: 'رمّاحين الجليد', w: ['pike', 'board'], hp: 66, arm: .21, spd: 4.2, d: 'رمح وترس كبير، قوي ضد الخيل' },
    guard: { name: 'فأس الشمال', many: 'فؤوس الشمال', w: ['axe2'], hp: 88, dmg: 37, arm: .34, reach: 2.05, gap: 1.75, spd: 4.2, brk: 2.4, cavx: 1.35, d: 'فأس بإيدين الاثنتين، بيكسر التروس بس بدون ترس' },
    archer: { name: 'صيّاد الذئاب', many: 'صيّادين الذئاب', hp: 46, shot: 24, d: 'قوس صيد وفرو سميك' },
    marks: { name: 'قنّاص الصقيع', many: 'قنّاصة الصقيع', hp: 62, arm: .24, spd: 4.4, d: 'قوس قوي ودرع زرد' },
    rider: { name: 'خيّال الثلج', many: 'خيّالة الثلج', w: ['lance', 'round'], foot: 'axe', hp: 72, arm: .24, spd: 9.0, horse: 100, up: [], d: 'حصان قوي وخيّال متين، بس أبطأ' },
    knight: { name: 'حارس الدبّ', many: 'حرّاس الدبّ', kind: 'inf', w: ['axe', 'board'], hp: 118, dmg: 34, arm: .45, blk: .5, spd: 4.1, reach: 1.8, gap: 1.35, horse: 0, war: 0, brk: 1.8, skill: .8, cost: 215, wage: 8, pow: 6.1, d: 'أقوى جندي على رجليه، بفرو دبّ وترس كبير' },
  },
  j: {
    levy: { name: 'جبلي', many: 'جبليين', hp: 47, spd: 4.4, d: 'رمح بدون ترس، رخيص' },
    spear: { name: 'حامل الحربة', many: 'حملة الحراب', w: ['halb'], hp: 66, dmg: 23, arm: .25, blk: .2, spd: 4.1, reach: 2.7, cavx: 2.2, d: 'حربة طويلة، أقوى واحد ضد الخيل' },
    guard: { name: 'حارس الصخر', many: 'حرّاس الصخر', w: ['mace', 'tower'], hp: 86, dmg: 23, arm: .40, blk: .46, spd: 3.9, gap: 1.55, ap: .5, d: 'دبّوس بيكسر الدروع وترس عالي. بطيء وصعب يوقع' },
    archer: { name: 'نشّاب', many: 'نشّابين', w: ['xbow', 'bolts'], hp: 45, shot: 30, rate: 6.9, err: .024, spd: 4.4, ap: .3, ammo: 18, cost: 45, pow: 2.1, d: 'نشّاب ضربته قوية وتعبئته بطيئة' },
    marks: { name: 'نشّاب الحصون', many: 'نشّابين الحصون', w: ['xbow', 'bolts'], hp: 66, arm: .32, shot: 40, rate: 6.5, err: .016, spd: 4.2, ap: .4, ammo: 20, d: 'نشّاب ثقيل بيخرق الدرع' },
    rider: { name: 'خيّال الجبل', many: 'خيّالة الجبل', w: ['lance', 'kite'], foot: 'mace', hp: 72, arm: .27, spd: 8.8, horse: 110, d: 'رمح وترس طويل، أبطأ ومتين' },
    knight: { name: 'فارس الحديد', many: 'فرسان الحديد', foot: 'mace', hp: 108, dmg: 35, arm: .55, spd: 8.1, horse: 165, cost: 280, pow: 7.4, d: 'صفائح حديد كاملة، أثقل فارس وأبطأهم' },
  },
  m: {
    levy: { name: 'فلّاح', many: 'فلّاحين', d: 'رخيص، بيتدرّب بسرعة' },
    spear: { name: 'رمّاح المرج', many: 'رمّاحين المرج', w: ['pike', 'kite'], hp: 66, dmg: 20, arm: .22, d: 'رمح وترس طويل، قوي ضد الخيل' },
    guard: { name: 'سيّاف المرج', many: 'سيّافة المرج', w: ['sword', 'kite'], hp: 90, dmg: 29, arm: .39, d: 'سيف وترس طويل ودرع زرد، متوازن' },
    archer: { name: 'صيّاد المرج', many: 'صيّادين المرج', err: .026, d: 'قوس دقيق من بعيد' },
    marks: { name: 'رامي القوس الطويل', many: 'رماة القوس الطويل', w: ['long', 'quiver'], shot: 37, rate: 4.1, err: .015, arm: .16, d: 'قوس طويل، أبعد وأدق رمية' },
    rider: { name: 'خيّال المرج', many: 'خيّالة المرج', w: ['lance', 'kite'], d: 'رمح وترس على حصان سريع' },
    knight: { name: 'فارس المرج', many: 'فرسان المرج', dmg: 42, arm: .48, cost: 270, pow: 7.2, d: 'خوذة مقفولة وحصان مدرّع، أقوى ضربة هجوم' },
  },
  b: {
    levy: { name: 'بحّار', many: 'بحّارة', jav: 1, jd: 17, d: 'بيرمي مزراق وبعدها بيقاتل برمح' },
    spear: { name: 'رامي المزاريق', many: 'رماة المزاريق', w: ['pike', 'oval'], hp: 60, arm: .17, jav: 3, jd: 25, d: 'ثلاث مزاريق وبعدها رمح وترس' },
    guard: { name: 'مقاتل السفن', many: 'مقاتلين السفن', w: ['axe', 'oval'], hp: 90, dmg: 29, arm: .35, spd: 4.4, brk: 1.6, jav: 2, jd: 30, d: 'فأس ودرع حراشف، ومزراقين قبل ما يشتبك' },
    archer: { name: 'رامي الساحل', many: 'رماة الساحل', shot: 21, rate: 3.2, d: 'قوس قصير ورمي سريع' },
    marks: { name: 'قوّاس المرفأ', many: 'قوّاسين المرفأ', shot: 28, rate: 2.8, err: .021, d: 'أسرع رامي، سهم ورا سهم' },
    rider: { name: 'خيّال الساحل', many: 'خيّالة الساحل', w: ['lance', 'oval'], foot: 'axe', spd: 9.9, d: 'رمح وترس بيضوي على حصان سريع' },
    knight: { name: 'فارس الموج', many: 'فرسان الموج', w: ['lance', 'oval'], foot: 'axe', hp: 95, dmg: 35, arm: .41, spd: 9.3, cost: 245, pow: 6.7, d: 'درع حراشف وعباية، أخف وأسرع من غيره' },
  },
};
export const kindOf = (c, role) => c && PEOPLE[c] ? c + '_' + role : role;
for (const c in PEOPLE) for (const r of ROLES) { const T = TROOPS[c + '_' + r] = { ...TROOPS[r], ...PEOPLE[c][r], role: r, cul: c }; T.up = T.up.map(k => c + '_' + k); if (T.horse === 0) delete T.horse; }
// plain soldiers become the matching ones of a people: new armies, and worlds saved before the peoples came
export const ofPeople = (t, c) => { const o = {}; for (const k in t) { const q = ROLES.includes(k) ? kindOf(c, k) : k; o[q] = (o[q] || 0) + t[k]; } return o; };
export const HOMEC = ['m', 'b', 'j', 'r', 'b', 'r', 'm', 'j', 's', 'r'];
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
export const HERO_HP = 150;

export const PLACE = {
  home:    { name: 'مدينة رئيسية', income: 150, pool: 26, poolRate: 9, cap: 0, foodMax: 160, garr: 40, wall: 1, r: 26 },
  city:    { name: 'مدينة', income: 230, pool: 24, poolRate: 8, cap: 30, foodMax: 150, garr: 60, wall: 1, r: 26 },
  castle:  { name: 'قلعة', income: 90, pool: 10, poolRate: 3, cap: 18, foodMax: 100, garr: 45, wall: 1, r: 20 },
  village: { name: 'قرية', income: 45, pool: 12, poolRate: 4, cap: 4, foodMax: 60, garr: 0, wall: 0, r: 15 },
};
export const BASE_CAP = 45;            // soldiers a lord can lead before he owns anything beyond his home
export const TAX = 20, LOY = 60;        // what people are used to paying (percent), and how they feel about a new world
// how prices go when people are unhappy: up to double
export const dear = l => 1 + Math.max(0, Math.min(1, (50 - l) / 42));
export const FOOD_PER_MAN = .16;       // food units one soldier eats in a day
export const FOOD_PRICE = { village: 2, city: 4, home: 3, castle: 6 };
export const FOOD_BAG = 60;            // plus one for every two soldiers
// what besiegers build, one thing at a time. t: seconds of work for thirty men
export const ENG = { lad: { n: 'السلالم', t: 24 }, ram: { n: 'مدمّر الباب', t: 32 }, cat: { n: 'المنجنيق', t: 30, max: 3 } };
export const START = { gold: 900, food: 50, troops: { levy: 12, spear: 6, archer: 6, rider: 2 } };

// two colours and a shield pattern for each realm
export const PALETTE = [
  [[.72, .13, .12], [.94, .82, .45]], [[.12, .28, .62], [.93, .90, .82]], [[.10, .42, .28], [.95, .84, .40]], [[.86, .60, .12], [.20, .13, .10]], [[.42, .16, .48], [.92, .84, .60]],
  [[.08, .42, .48], [.95, .93, .88]], [[.16, .16, .19], [.86, .26, .16]], [[.90, .87, .80], [.60, .10, .14]], [[.56, .30, .12], [.90, .80, .62]], [[.76, .32, .44], [.98, .92, .82]],
  [[.36, .48, .16], [.96, .92, .74]], [[.22, .34, .44], [.92, .66, .24]], [[.58, .52, .10], [.18, .20, .30]], [[.30, .10, .22], [.90, .70, .74]], [[.62, .62, .60], [.16, .30, .26]], [[.20, .24, .12], [.86, .50, .20]],
];
export const BANDIT_C = [[.34, .29, .24], [.52, .46, .36]];
export const FREE_C = [[.50, .47, .42], [.80, .76, .68]];

export const NAMES = {
  home: ['سَروان', 'المنارة', 'دار الغيم', 'عين الصقر', 'مرسى الريح', 'تلّ النجوم', 'بيت السنديان', 'الرُّبى', 'قصر الندى', 'واحة الهلال'],
  city: ['الجوهرة', 'برّ الشمال', 'ميناء الزمرّد', 'سوق الأربعاء', 'نهر الفضة', 'القنطرة'],
  castle: ['قلعة الذئب', 'قلعة الصخرة', 'حصن الرعد', 'قلعة الغراب', 'حصن الشوك', 'قلعة الحارس', 'حصن السدّ', 'قلعة الجمر', 'حصن الثلج', 'قلعة العقاب', 'حصن الملح', 'قلعة السراب'],
  village: ['زيتونة', 'العين', 'كرم العنب', 'التينة', 'البيدر', 'الطاحونة', 'السهل', 'المرج', 'الجسر', 'الوادي', 'النخلات', 'الحقل', 'الدالية', 'المعصرة', 'الرمّانة', 'السفح', 'البركة', 'الشجرة', 'المنحل', 'اللوزة', 'الينبوع', 'الصنوبر'],
  lord: ['الأمير رعد', 'الأميرة سَفانة', 'الأمير غسّان', 'الأمير لؤي', 'الأميرة ريما', 'الأمير شاهين', 'الأمير ضرغام', 'الأميرة هند', 'الأمير باسل', 'الأمير نوّار', 'الأمير عقاب', 'الأميرة لُجين', 'الأمير جسّار', 'الأميرة دانة'],
  bandit: ['قطّاع طرق', 'لصوص الوادي', 'عصابة الليل', 'ذئاب الطريق'],
};

// things carried from town to town: cheap here, dear there
export const GOODS = { salt: { n: 'ملح', p: 22 }, honey: { n: 'عسل', p: 34 }, oil: { n: 'زيت', p: 42 }, cloth: { n: 'قماش', p: 58 }, iron: { n: 'حديد', p: 76 }, spice: { n: 'بهارات', p: 120 } };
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
