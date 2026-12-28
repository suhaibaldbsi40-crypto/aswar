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
export const TIDS = Object.keys(TROOPS);
export const TIX = Object.fromEntries(TIDS.map((k, i) => [k, i]));
export const HERO_IX = 7;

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
export const FOOD_PER_MAN = .16;       // food units one soldier eats in a day
export const FOOD_PRICE = { village: 2, city: 4, home: 3, castle: 6 };
export const FOOD_BAG = 60;            // plus one for every two soldiers
export const PREP = { ladders: 26, ram: 60 }; // seconds of siege work
export const START = { gold: 900, food: 50, troops: { levy: 12, spear: 6, archer: 6, rider: 2 } };

// two colours and a shield pattern for each realm
export const PALETTE = [
  [[.72, .13, .12], [.94, .82, .45]], [[.12, .28, .62], [.93, .90, .82]], [[.10, .42, .28], [.95, .84, .40]], [[.86, .60, .12], [.20, .13, .10]], [[.42, .16, .48], [.92, .84, .60]],
  [[.08, .42, .48], [.95, .93, .88]], [[.16, .16, .19], [.86, .26, .16]], [[.90, .87, .80], [.60, .10, .14]], [[.56, .30, .12], [.90, .80, .62]], [[.76, .32, .44], [.98, .92, .82]],
  [[.36, .48, .16], [.96, .92, .74]], [[.22, .34, .44], [.92, .66, .24]],
];
export const BANDIT_C = [[.34, .29, .24], [.52, .46, .36]];
export const FREE_C = [[.50, .47, .42], [.80, .76, .68]];

export const NAMES = {
  home: ['سَروان', 'المنارة', 'دار الغيم', 'عين الصقر', 'مرسى الريح', 'تلّ النجوم', 'بيت السنديان', 'الرُّبى', 'قصر الندى', 'واحة الهلال'],
  city: ['الجوهرة', 'برّ الشمال', 'ميناء الزمرّد', 'سوق الأربعاء', 'نهر الفضة', 'القنطرة'],
  castle: ['قلعة الذئب', 'قلعة الصخرة', 'حصن الرعد', 'قلعة الغراب', 'حصن الشوك', 'قلعة الحارس', 'حصن السدّ', 'قلعة الجمر', 'حصن الثلج', 'قلعة العقاب', 'حصن الملح', 'قلعة السراب'],
  village: ['زيتونة', 'العين', 'كرم العنب', 'التينة', 'البيدر', 'الطاحونة', 'السهل', 'المرج', 'الجسر', 'الوادي', 'النخلات', 'الحقل', 'الدالية', 'المعصرة', 'الرمّانة', 'السفح', 'البركة', 'الشجرة', 'المنحل', 'اللوزة', 'الينبوع', 'الصنوبر'],
  lord: ['الأمير رعد', 'الأميرة سَفانة', 'الأمير غسّان', 'الأمير لؤي', 'الأميرة ريما', 'الأمير شاهين', 'الأمير ضرغام', 'الأميرة هند', 'الأمير باسل', 'الأمير نوّار'],
  bandit: ['قطّاع طرق', 'لصوص الوادي', 'عصابة الليل', 'ذئاب الطريق'],
};

// things carried from town to town: cheap here, dear there
export const GOODS = { salt: { n: 'ملح', p: 22 }, honey: { n: 'عسل', p: 34 }, oil: { n: 'زيت', p: 42 }, cloth: { n: 'قماش', p: 58 }, iron: { n: 'حديد', p: 76 }, spice: { n: 'بهارات', p: 120 } };
export const GIDS = Object.keys(GOODS);
export const PIT = [{ t: { levy: 1 }, g: 8, n: 'ضد مجنّد' }, { t: { spear: 1 }, g: 16, n: 'ضد رمّاح' }, { t: { guard: 1 }, g: 32, n: 'ضد حارس' }, { t: { guard: 3 }, g: 90, n: 'ضد ثلاثة حرّاس' }, { t: { guard: 3, spear: 3 }, m: { guard: 2, spear: 3 }, g: 70, n: 'فريق ضد فريق' }];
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
