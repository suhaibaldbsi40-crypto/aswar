// Puts it together: loads, connects, and switches between the map, a town and a battle.
import { Engine, LEVELS, LITE, loadWorldTex, sharpen, U } from './gfx.js';
import { loadUnits, loadPeople, loadHero, lite } from './units.js';
import { MapView } from './mapview.js';
import { BattleView, TownView } from './stage.js';
import { TalkView } from './parley.js';
import { RoomView } from './roomview.js';
import { Input } from './input.js';
import { Sound } from './snd.js';
import { UI, h, ic } from './ui.js';
import { install } from './screens.js';
import { Online, Solo, store, token, hasSolo } from './net.js';
import { buildMap, seat } from '../shared/map.js';
import { TROOPS, TIDS } from '../shared/data.js';
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches; if (touch) document.body.classList.add('touch');
const opt = Object.assign({ q: '', sfx: .6, mu: .35, mute: 0, sens: 1, name: '' }, (() => { try { return JSON.parse(store.get('aswar.opt') || '{}'); } catch { return {}; } })()); if (Q.get('q')) opt.q = Q.get('q');
// Drawing goes by steps, from the plainest to the finest. It starts plain on any machine, climbs only while frames are quick, and drops at once when they are not.
const phone = Q.has('lite') ? Q.get('lite') === '1' : touch && Math.min(screen.width, screen.height) < 600; if (phone) { LITE.set(); lite.on = true; document.body.classList.add('phone'); }
const STEPS = phone ? [[0, .5], [0, .7], [0, .95], [0, 1.25], [1, 1.35], [2, 1.6]] : [[0, .45], [0, .65], [0, 1], [1, 1], [2, 1], [3, 1]], TOP = { low: 3, medium: 4, high: 5 }; // by itself it never goes past 4
// is the page being drawn without the graphics card?
const gpu = (() => { let name = '', soft = false; const ctx = o => { try { return document.createElement('canvas').getContext('webgl2', o); } catch { return null; } }; const g = ctx({}); if (g) { const x = g.getExtension('WEBGL_debug_renderer_info'); name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); g.getExtension('WEBGL_lose_context')?.loseContext(); const c = ctx({ failIfMajorPerformanceCaveat: true }); if (c) c.getExtension('WEBGL_lose_context')?.loseContext(); soft = !c || /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name); } return { name, soft }; })();
const top = () => TOP[opt.q] ?? 4;
const seen = (() => { try { return JSON.parse(store.get('aswar.step') || '{}'); } catch { return {}; } })(); // where this machine settled last time
const start0 = Math.min(top(), Q.has('step') ? +Q.get('step') : opt.q ? TOP[opt.q] : gpu.soft ? 0 : seen.g === gpu.name && seen.s >= 0 ? Math.min(seen.s, 4) : 2);
const app = window.app = { opt, gpu, step: start0, STEPS, q: { ...LEVELS[STEPS[start0][0]] }, realms: {}, places: [], me: {}, st: null, mode: 'menu', setOpt(k, v) { opt[k] = v; store.set('aswar.opt', JSON.stringify(opt)); } };
app.setStep = (n, why) => { n = Math.max(0, Math.min(top(), n)); const [l, s] = STEPS[n]; app.step = n; if (LEVELS[l].n !== app.q.n) app.E.level(LEVELS[l], [app.map3?.scene, app.view?.scene]); app.E.scale = s; app.fit(); pace.settle = performance.now() + 900; pace.reset(); if (app.net?.w && app.mode !== 'battle') app.net.w.maxField = app.q.men; };
app.setQuality = k => { app.setOpt('q', k); pace.cap = 9; app.setStep(k ? TOP[k] : Math.min(app.step, 4)); };
// how long frames take: the middle one of the last few, so that one hitch does not count
const pace = app.pace = { a: [], sum: 0, good: 0, cap: opt.q ? 9 : seen.g === gpu.name ? seen.c ?? 9 : 9, settle: 0, up: 0, ms: 0, reset() { this.a.length = 0; this.sum = 0; },
  add(raw, now) {
    if (now < this.settle || raw > 5) return this.reset(); this.a.push(raw); this.sum += raw; if (this.a.length < 4 || this.sum < .7) return; const L = this.a.sort((x, y) => x - y), f = L[L.length >> 1]; this.ms = f * 1000; this.reset(); const n = app.step;
    if (f > .036) { this.good = 0; if (n > 0) { if (now - this.up < 12000) this.cap = n - 1; app.setStep(f > .16 ? 0 : n - (f > .07 ? 2 : 1)); this.note(); } else this.low = (this.low || 0) + 1; return; }
    if (f > .0215) { this.good = 0; if (n > 3) { this.bad = (this.bad || 0) + 1; if (this.bad > 2) { this.bad = 0; this.cap = n - 1; app.setStep(n - 1); this.note(); } } return; }
    this.bad = 0; this.low = 0; this.good++; if (this.good >= (n < 3 ? 4 : 9) && n < Math.min(top(), this.cap)) { this.good = 0; this.up = now; app.setStep(n + 1); this.note(); } },
  note() { store.set('aswar.step', JSON.stringify({ g: gpu.name, s: app.step, c: this.cap })); } };
const step = (t, k) => { $('ldt').textContent = t; $('ldb').style.width = k * 100 + '%'; return new Promise(r => setTimeout(r, 16)); };
const loading = (on, t = '') => { $('load').classList.toggle('off', !on); if (on) { $('ldt').textContent = t; $('ldb').style.width = '100%'; } };
let last = performance.now();

async function boot() {
  const cv = $('view'); try { app.E = new Engine(cv, app.q); } catch (e) { $('ldt').textContent = 'متصفحك ما بيدعم الرسم ثلاثي الأبعاد. جرّب متصفح ثاني أو جهاز ثاني.'; return; }
  const fit = () => app.E.resize(innerWidth, innerHeight); addEventListener('resize', fit); app.fit = fit; app.E.scale = STEPS[app.step][1]; fit(); app.input = new Input(cv); app.input.touch = touch; app.input.sens = opt.sens; app.input.fix = opt.stk === 'fix'; app.pads(); app.snd = new Sound(); app.snd.vol = opt.sfx; app.snd.mus = opt.mu; app.snd.off = !!opt.mute; if (phone) app.snd.max = 9; install(UI); app.ui = new UI(app); addEventListener('pointerdown', () => app.snd.on(), { capture: true }); addEventListener('keydown', () => app.snd.on(), { capture: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); loading(true, 'كرت الشاشة توقف. عم نعيد فتح اللعبة'); setTimeout(() => location.reload(), 1500); });
  await step('عم نجهّز الأرض', .1); app.map = buildMap(); await step('عم نجهّز الجيوش', .3); let k = .3; const up = p => p.then(r => { k += .25; step('عم نجهّز الجيوش', k); return r; }); const tq = lite.on ? app.q : { ...app.q, tex: app.step < 2 ? 256 : 512, aniso: app.step < 2 ? 1 : app.q.n > 1 ? 8 : 2 }; [app.tex, app.sets] = await Promise.all([up(loadWorldTex(tq, 'assets/')), up(loadUnits('assets/', tq))]);
  await step('عم نرسم الخريطة', .9); app.map3 = new MapView(app); app.map3.once = 1; app.map3.cx = 590; app.map3.cz = 700; app.map3.D = app.map3.wantD = 210; app.map3.follow = false; app.places = app.map.places.map(p => ({ ...p, owner: null })); app.map3.show(true); app.view = app.map3; app.input.h = { key: c => key(c) };
  app.online = await fetch('health', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => j?.game === 'aswar' ? j : null).catch(() => null); menu(); await app.ready(app.map3); last = performance.now(); requestAnimationFrame(loop); setTimeout(() => loading(false), 100);
}
app.auto = Q.has('manual') && !Q.has('plan'); // the test bench goes straight to the fighting
app.pads = () => { document.documentElement.style.setProperty('--bs', opt.bs || 1); app.input.z = opt.bs || 1; };
app.frame = dt => app.view?.frameStep(dt);
function loop(now) {
  if (Q.has('manual')) return;
  requestAnimationFrame(loop); if (app.warm) { last = now; return; } const raw = (now - last) / 1000; last = now; const dt = Math.min(.1, Math.max(.001, raw)); if (document.hidden) return; try { if (app.mode === 'menu') { app.map3.cx = 590 + Math.sin(now / 26000) * 160; app.map3.cz = 690 + Math.cos(now / 31000) * 110; } app.view?.frameStep(dt); } catch (e) { if (!app.err) { app.err = e; console.error(e); } }
  if (!Q.has('noscale')) pace.add(raw, now); if (opt.fps) meter(raw);
}
// the frame counter from the settings
let mt = 0, mn = 0, mw = 0; function meter(raw) { mt += raw; mn++; mw = Math.max(mw, raw); if (mt < 1) return; const e = app.fpsEl ??= (() => { const d = h('div', { class: 'fps', dir: 'rtl' }); document.body.append(d); return d; })(); e.textContent = `${Math.round(mn / mt)} إطار بالثانية · أبطأ إطار ${Math.round(mw * 1000)} · مستوى ${app.step + 1} من 6 · ${app.E.W}×${app.E.H}${gpu.soft ? ' · بدون كرت الشاشة' : ''}`; mt = mn = mw = 0; }
app.setFps = v => { app.setOpt('fps', v); if (!v) { app.fpsEl?.remove(); app.fpsEl = null; } };
// get a scene's shaders ready while the loading screen is still up, so nothing freezes when it opens
app.ready = async v => { if (Q.has('manual')) return; app.warm = true; try { app.E.r.setRenderTarget(app.E.rt); await Promise.race([app.E.r.compileAsync(v.scene, v.cam), new Promise(r => setTimeout(r, 9000))]); app.E.r.setRenderTarget(null); if (app.view === v) v.frameStep(.016); } catch (e) { console.error(e); } app.warm = false; last = performance.now(); pace.settle = last + 1500; pace.reset(); };
// on a phone the whole screen goes to the game where the browser allows it, and it stays lit
app.full = on => { const e = document.documentElement; try { const p = on ? (document.fullscreenElement ? null : e.requestFullscreen?.({ navigationUI: 'hide' })) : document.exitFullscreen?.(); p?.catch?.(() => {}); } catch {} };
const awake = () => { try { navigator.wakeLock?.request('screen').then(l => { app.wl = l; }, () => {}); } catch {} }; if (touch) document.addEventListener('visibilitychange', () => { if (!document.hidden && app.mode !== 'menu') awake(); });
function menu() {
  app.mode = 'menu'; app.snd.scene('menu'); const code = (Q.get('w') || '').slice(0, 12); const name = h('input', { maxlength: 16, value: opt.name, placeholder: 'اسمك', autocomplete: 'off', 'aria-label': 'اسمك' }); const fresh = f => () => app.ui.choose(start(f)); const start = (f) => () => { app.setOpt('name', name.value.trim() || 'أمير'); app.snd.on(); if (touch) { app.full(true); awake(); } m.remove(); loading(true, 'عم ندخل العالم'); setTimeout(f, 30); }; const wc = h('input', { maxlength: 12, value: code, placeholder: 'رمز العالم', autocomplete: 'off', dir: 'ltr', 'aria-label': 'رمز العالم' });
  const m = h('div', { class: 'menu' }, h('div', { class: 'in' }, h('h1', {}, 'أسوار'), h('p', {}, 'مدينتك، جيشك، وقلاع الكل طمعان فيها. اجمع الجنود، حاصر، وقاتل بنفسك بالصف الأول.'), name,
    app.online && h('button', { class: 'go', on: start(() => play(new Online(net({ world: code })))) }, code ? `ادخل عالم ${code}` : 'العب أونلاين', h('small', {}, `${app.online.players || 0} لاعب متصل هلأ`)), app.online && !code && h('div', { class: 'row' }, wc, h('button', { on: () => { const v = wc.value.trim().replace(/[^A-Za-z0-9_-]/g, ''); if (!v) { wc.focus(); return; } history.replaceState(null, '', '?w=' + v); start(() => play(new Online(net({ world: v }))))(); } }, 'عالم مع أصحابك')),
    hasSolo() && h('button', { class: app.online ? '' : 'go', on: start(() => play(new Solo(net({})))) }, 'كمّل لعبتك لحالك'), h('button', { class: app.online || hasSolo() ? '' : 'go', on: fresh(() => play(new Solo(net({ fresh: true })))) }, hasSolo() ? 'لعبة جديدة لحالك' : 'العب لحالك', h('small', {}, 'ضد ملوك الكمبيوتر')), h('div', { class: 'row' }, h('button', { on: () => app.ui.help() }, 'كيف بلعب؟'), h('button', { on: () => app.ui.settings() }, 'الإعدادات')), gpu.soft && h('p', { class: 'note warn' }, 'متصفحك عم يرسم اللعبة بدون كرت الشاشة، فرح تكون بطيئة. ', h('button', { class: 'lnk', on: () => app.ui.gpuHelp() }, 'كيف أشغّله؟')), !app.online && h('p', { class: 'note' }, 'هاي النسخة للعب لحالك. اللعب ضد لاعبين حقيقيين بيشتغل من رابط السيرفر.'))); if (!app.online) m.append(h('claude-share', { style: 'position:absolute;top:14px;left:14px' })); app.menuEl = m; $('ui').append(m);
}
const net = o => ({ name: opt.name, cul: opt.cul, look: opt.look, map: app.map, onmsg: on, onstate: state, maxField: app.q.men, ...o });
function play(n) { app.net = n; app.solo = n instanceof Solo; }
app.send = m => app.net?.send(m);
app.quit = () => { app.net?.close(); location.reload(); };
app.goTo = (x, z) => { if (app.mode !== 'map') return; if (app.ui.scouting) { app.ui.scout(0); app.send({ t: 'scout', x, z }); app.snd.play('hoof', .5); return; } app.ui.sel = null; app.ui.sig = ''; app.send({ t: 'move', x, z }); app.map3.follow = true; app.snd.play('ui', .3); };
app.pick = o => { if (app.ui.scouting) { const p = o.place !== undefined ? app.places[o.place] : o.party || null; if (p) return app.goTo(p.x, p.z); } app.ui.pick(o); };
function state(s, x) { if (s === 'pick') { loading(false); if (x.dup) app.ui.toast(`سبقك ${x.dup} على هالشخصية. اختار غيرها.`, 'no', true); app.ui.choose(() => { loading(true, 'عم ندخل العالم'); app.net.cul = opt.cul; app.net.look = opt.look; app.send({ t: 'cul', c: opt.cul, lk: opt.look }); }, x.k, x.l, 1); return; } if (s === 'no') { loading(false); app.ui.win('ما قدرنا ندخلك', h('p', {}, x), h('div', { class: 'acts' }, h('button', { class: 'go', on: () => location.reload() }, 'ارجع للبداية'))); return; } app.ui.conn(s); }
// his character was somebody else's too, from the time when that could happen: he chooses once
function relook(m) { app.ui.looks(app.realms[app.me.realm]?.lk, v => app.send({ t: 'look', v }), m.dup ? `سبقك ${m.dup} على هالشخصية. اختار غيرها.` : 'كان في لاعبين بنفس الشخصية، وصار لكل لاعب شخصية لحاله. اختار شخصيتك، وبتضلّ معك.', 'اختارها', m.l || {}, 1); }
function toMap() { if (app.view !== app.map3) { app.view?.dispose(); app.view = app.map3; } app.map3.show(true); app.mode = 'map'; app.input.stop({ key: c => key(c), zoom: () => {} }); app.ui.map(); app.ui.sig = ''; app.snd.scene('map'); }
const nap = ms => new Promise(r => setTimeout(r, ms));
const heroes = who => [...new Set([app.realms[app.me.realm]?.lk, ...(who || []).filter(k => k > 0)])].filter(Boolean).map(k => loadHero(app.sets, 'h' + k));
function enter(make, text, who) { loading(true, text); app.map3.show(false); app.ui.hideMap(); app.busy = []; const res = app.lastRes; app.lastRes = null; Promise.race([Promise.all([nap(60), sharpen(app.q), loadPeople(app.sets, who || []), ...heroes(who)]), nap(7000)]).then(() => { if (app.view !== app.map3) app.view?.dispose(); try { app.view = make(); } finally { const q = app.busy; app.busy = null; for (const m of q) on(m); if (res && performance.now() - res.at < 4000) app.ui.result(res); const v = app.view; (v ? app.ready(v) : Promise.resolve()).then(() => setTimeout(() => loading(false), 60)); } }); }
function key(c) { if (app.mode === 'map') { if (c === 'Enter' && !app.solo) app.ui.openChat(); if (c === 'KeyI') app.ui.army(); if (c === 'Escape') app.ui.closeWin(); if (c === 'KeyH') app.ui.help(); if (c === 'Space') app.map3.follow = true; } else if (c === 'Escape') app.ui.closeWin(); }
function on(m) {
  if (app.busy) { app.busy.push(m); return; }
  if (m instanceof ArrayBuffer) { if (app.mode === 'battle' && app.view.snap) app.view.snap(m); return; }
  switch (m.t) {
    case 'pick': state('pick', m); break; case 'relook': relook(m); break;
    case 'hello': { if (m.me.re) setTimeout(() => relook({ l: m.me.lks }), 900); const again = !!app.me.party; app.me = m.me; app.pid = m.me.pid; if (!app.solo) store.set('aswar.in.' + (app.net?.world || ''), '1'); app.places = m.places; app.realms = m.realms; app.map3.once = 0; app.map3.setFog(m.fog, m.grid); if (again) { app.map3.parties.forEach(p => { if (p.fl) app.map3.scene.remove(p.fl); }); app.map3.parties.clear(); } if (!again) { app.map3.follow = true; app.map3.wantD = 120; } if (app.mode === 'battle') app.resync = true; else toMap(); setTimeout(() => { if (!app.busy) loading(false); }, 300); if (m.me.fell) setTimeout(() => app.ui.win('سقطت مملكتك وأنت برّا', h('p', {}, `كل مدنك وقلاعك صارت بيد ${m.me.fell}. هاي بداية جديدة: مدينة وجيش جديد.`), h('div', { class: 'acts' }, h('button', { class: 'go', on: () => app.ui.closeWin() }, 'يلا'))), 900); else if (m.me.isNew && !again) setTimeout(() => { if (app.mode === 'map') app.ui.help(); }, 700); break; }
    case 'me': app.st = m; if (app.resync) { app.resync = false; if (m.b === null || m.b === undefined) toMap(); } if (app.mode === 'map' && m.in !== null && m.in !== undefined && !m.b) town(m.in); app.ui.me(m); if (app.mode === 'talk') app.view.ui?.fresh(); break;
    case 'realms': app.realms = m.r; heroes(); app.ui.redo(); break; case 'pl': app.places[m.p.id] = m.p; app.ui.sig = ''; break; case 'fog': app.map3.addFog(m.c); break; case 'mv': app.map3.update(m); if (app.ui.sel?.party && app.mode === 'map') app.ui.card(); break;
    case 'at': if (app.mode === 'map') { app.ui.sel = null; app.ui.sig = ''; app.ui.card(); } break; case 'meet': if (app.mode === 'map') { app.ui.sel = { party: m.id, t: performance.now() }; app.ui.sig = ''; app.ui.card(); } break;
    case 'in': town(m.p); break; case 'out': if (app.mode === 'town') toMap(); break; case 'enc': app.ui.enc(m); break; case 'ally': app.ui.allyCall(m); break; case 'sos': app.ui.sos(m); break;
    case 'dead': if (app.mode !== 'map') toMap(); app.st = null; app.ui.sel = null; app.ui.sig = ''; store.set('aswar.in.' + (app.net?.world || ''), ''); app.ui.fallen(m); break; case 'won': setTimeout(() => app.ui.crowned(m), 1500); break;
    case 'feed': if (app.mode === 'talk' && app.view.busyT > app.view.time) app.view.later(app.view.busyT - app.view.time + .4, () => app.ui.feed(m)); else app.ui.feed(m); break; case 'chat': app.ui.chat(m); break; case 'vs': if (app.mode === 'town') app.view.others(m.v); break;
    case 'qend': app.ui.questEnd(m); break;
    case 'talk': if (app.mode === 'battle') { app.send({ t: 'talk', k: 'bye' }); break; } app.mode = 'talk'; app.ui.asked(null); { const w = app.realms[m.who] || {}, mp = m.place !== null ? app.map.places[m.place] : null, ow = mp && app.realms[app.places[m.place]?.owner], cul = w.cu, mc = app.realms[app.me.realm].cu; enter(() => new TalkView(app, m, mp && mp.type !== 'village' ? { kind: 'fort', size: mp.type === 'castle' ? 'castle' : 'city', seed: mp.id + 3, biome: mp.biome, land: seat(mp) } : { kind: 'field', seed: m.seed, biome: m.biome, land: m.land }, { pc: mp?.cul, hour: mp ? .3 : m.hour, c1: ow?.c[0], c2: ow?.c[1], em: ow?.em || 0, his: w.c ? w : null, cul, myCul: mc, armor: 1 }), m.way === 'envoy' ? 'المبعوث عم يدخل عليك' : `عم تلاقي ${w.name || ''}`, [cul, mc]); } break;
    case 'talkx': if (app.mode === 'talk' && app.view.m?.id === m.id) { if (m.k === 'end') { const w = app.realms[app.view.m.who]?.name || ''; toMap(); if (!m.me && m.why !== 'fight') app.ui.toast(m.why === 'late' ? 'طوّل الحديث وخلص' : m.why === 'gone' ? `انقطع الاتصال مع ${w}` : `${w} خلّص الحديث ومشي`, '', true); } else app.view.heard(m); } break; case 'talkq': app.ui.asked(m.id ? m : null); break;
    case 'battle': app.resync = false; app.mode = 'battle'; app.ui.encEl?.remove(); app.ui.encEl = null; enter(() => new BattleView(app, m), m.type === 'siege' ? 'عم نقرّب من السور' : 'عم نصفّ الجيوش', [...m.agents.map(a => TROOPS[TIDS[a[2]]]?.cul), ...m.parties.map(p => p.hero?.look)]); break;
    case 'be': if (app.mode === 'battle') app.view.events(m.e); break; case 'res': { const show = () => app.ui.result(m); if (app.mode === 'battle') { toMap(); } show(); m.at = performance.now(); app.lastRes = m; break; }
  }
}
function town(id) { if (app.mode === 'town' && app.view.place?.id === id) return; const p = app.places[id]; if (!p) return; app.mode = 'town'; const own = app.realms[p.owner]; const mp = app.map.places[id]; enter(() => new TownView(app, p, p.type === 'village' ? { kind: 'village', seed: id + 3, biome: mp.biome, land: seat(mp) } : { kind: 'fort', size: p.type === 'castle' ? 'castle' : 'city', seed: id + 3, biome: mp.biome, land: seat(mp) }, { pc: mp.cul, hour: .3, c1: own?.c[0] || [.5, .47, .42], c2: own?.c[1] || [.8, .76, .68], em: own?.em || 0, me: app.realms[app.me.realm], cul: mp.cul, prod: mp.prod, armor: 1 }), `عم ندخل ${p.name}`, [mp.cul]); }
// through a door: the street stays as it is and waits until you are out again
app.room = k => { const t = app.view; if (app.mode !== 'town' || t.room || app.busy) return; loading(true, k === 'inn' ? 'عم ندخل الخان' : 'عم ندخل قاعة الحكم'); t.ui.close(); t.hide?.(); app.input.stop(); app.busy = []; nap(60).then(() => { try { app.view = new RoomView(app, t.place, k, t.info, t); } catch (e) { console.error(e); app.view = t; t.back(k); } finally { open(); } }); };
app.street = () => { const r = app.view, t = r.street; if (app.mode !== 'town' || !t || app.busy) return; r.street = null; r.dispose(); app.view = t; t.back(r.room); };
const open = () => { const q = app.busy; app.busy = null; for (const m of q) on(m); const v = app.view; (v ? app.ready(v) : Promise.resolve()).then(() => setTimeout(() => loading(false), 60)); };
app.toMap = toMap; boot().catch(e => { console.error(e); $('ldt').textContent = 'ما اكتمل تحميل اللعبة. تأكد من النت وافتح الصفحة مرة ثانية.'; $('ldb').style.width = '0'; });
