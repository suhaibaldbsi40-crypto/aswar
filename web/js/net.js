// The line to the world: a server when there is one, or the same world run inside this page to play alone.
import { World } from '../shared/world.js';
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
export { store };
export const token = () => { let t = store.get('aswar.id'); if (!t || !/^[a-z0-9]{24,40}$/.test(t)) { const a = crypto.getRandomValues(new Uint8Array(16)); t = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('aswar.id', t); } return t; };
// ---- the servers this player knows: each is a world of its own, kept under its code ('' is the open one everybody with the bare link gets)
export const codeOf = v => { v = String(v || '').trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632); const q = /[?&]w=([^&#\s]*)/.exec(v); if (q) { try { v = decodeURIComponent(q[1]); } catch { return null; } } else if (/^https?:|^[\w-]+(\.[\w-]+)+(\/|$)/i.test(v)) return ''; return /^(~[2-8]|[A-Za-z0-9_-]{1,12})$/.test(v) ? v : null; };
export const servers = {
  all() { let L = null; try { L = JSON.parse(store.get('aswar.sv') || 'null'); } catch {} if (!Array.isArray(L)) { L = []; try { for (const k of Object.keys(localStorage)) { const m = /^aswar\.(keep|in)\.(.*)$/.exec(k); if (!m || !store.get(k)) continue; const c = m[2].replace(/[^A-Za-z0-9_-]/g, '').slice(0, 12); if (c !== m[2] && m[1] === 'keep' && !store.get('aswar.keep.' + c)) store.set('aswar.keep.' + c, store.get(k)); if (!L.some(o => o.c === c)) L.push({ c, at: c ? 1 : 2 }); } } catch {} this.save(L); } return L.filter(o => o && typeof o.c === 'string').sort((a, b) => (b.at || 0) - (a.at || 0)); },
  save(L) { store.set('aswar.sv', JSON.stringify(L.slice(0, 24))); }, get(c) { return this.all().find(o => o.c === c); },
  put(c, o) { const L = this.all(), i = L.findIndex(x => x.c === c), e = { ...(i < 0 ? { c } : L[i]), ...o }; if (i < 0) L.unshift(e); else L[i] = e; this.save(L); return e; },
  drop(c) { this.save(this.all().filter(o => o.c !== c)); try { localStorage.removeItem('aswar.keep.' + c); localStorage.removeItem('aswar.in.' + c); } catch {} },
  name(c, n) { return n || this.get(c)?.n || (c === '' ? 'السيرفر الرئيسي' : c[0] === '~' ? 'السيرفر الرئيسي ' + c[1] : 'سيرفر ' + c); },
  full(c, n) { n = this.name(c, n); return /^(ال)?سيرفر/.test(n) ? n : 'سيرفر ' + n; },
  link(c) { return location.origin + location.pathname + (c ? '?w=' + encodeURIComponent(c) : ''); },
  fresh() { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(6))].map(b => A[b % A.length]).join(''); },
  ask(L) { return fetch('s?w=' + L.map(encodeURIComponent).join(','), { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []); } };
export class Online {
  constructor(o) { Object.assign(this, o); this.tries = 0; this.open(); this.pt = setInterval(() => { if (this.ws?.readyState === 1) { if (this.sent && performance.now() - this.sent > 14000) { this.ws.close(); return; } if (!this.sent) this.sent = performance.now(); this.ws.send('{"t":"ping"}'); } }, 3000); }
  open() { clearTimeout(this.rt); const w = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); w.binaryType = 'arraybuffer'; this.sent = 0;
    w.onopen = () => { w.send(JSON.stringify({ t: 'join', id: token(), name: this.name, c: this.cul, lk: this.look, w: this.world || '', mk: this.mk || undefined, v: 1, keep: store.get('aswar.keep.' + (this.world || '')) || undefined })); };
    w.onmessage = e => { if (w !== this.ws) return; if (typeof e.data !== 'string') { if (!this.out) this.onmsg(e.data); return; } const m = JSON.parse(e.data); if (m.t === 'pong') { this.ping = performance.now() - this.sent; this.sent = 0; return; } if (m.t === 'keep') { store.set('aswar.keep.' + (this.world || ''), m.d); this.out?.(); return; } if (this.out) return; if (m.t === 'sv') { this.world = m.c; this.mk = ''; } if (m.t === 'pick') { if (!this.me) { this.onstate('pick', m); return; } } if (m.t === 'no') { this.dead = true; this.onstate('no', m); return; } if (m.t === 'hello') { this.me = 1; this.tries = 0; this.onstate('on'); } this.onmsg(m); };
    w.onclose = e => { if (w !== this.ws || this.dead) return; if (this.out) return this.out(); if (e.code === 4001) { this.dead = true; this.onstate('no', { k: 'twice', x: 'فتحت هالسيرفر بمكان ثاني بنفس الاسم، فوقفت هون.' }); return; } this.onstate('off'); this.tries++; this.rt = setTimeout(() => this.open(), Math.min(6000, 400 * 1.6 ** this.tries)); }; }
  send(m) { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(JSON.stringify(m)); }
  // off to another server: the world's last copy is fetched on the way out
  bye() { return new Promise(r => { if (this.ws?.readyState !== 1 || !this.me) { this.close(); return r(); } this.out = () => { this.close(); r(); this.out = () => {}; }; this.ws.send('{"t":"out"}'); setTimeout(() => this.out(), 1500); }); }
  close() { this.dead = true; clearInterval(this.pt); clearTimeout(this.rt); this.ws?.close(); }
}
export class Solo {
  constructor(o) { Object.assign(this, o); let save = null; if (!o.fresh) try { save = JSON.parse(store.get('aswar.solo') || 'null'); } catch {} if (save?.v !== 1) save = null; this.w = new World(o.map, { save, maxField: o.maxField, plan: { one: 0, many: 45 } }); this.fn = m => { if (m instanceof ArrayBuffer) this.onmsg(m); else { const s = JSON.stringify(m); queueMicrotask(() => { if (!this.dead) this.onmsg(JSON.parse(s)); }); } }; this.w.connect('me', o.name, this.fn, undefined, o.cul, o.look); if (save) this.w.msg('me', { t: 'name', v: o.name }); this.onstate('on'); this.last = performance.now(); this.tm = setInterval(() => this.tick(), 25); this.sv = setInterval(() => this.keep(), 12000); this.hide = () => { if (document.hidden) this.keep(); }; document.addEventListener('visibilitychange', this.hide); }
  tick() { const n = performance.now(); let d = Math.min(.2, (n - this.last) / 1000); if (d < .05) return; this.last = n; if (document.hidden) return; if (this.w.talks.size) return; while (d >= .05) { this.w.tick(.05); d -= .05; } this.last -= d * 1000; }
  keep() { try { store.set('aswar.solo', JSON.stringify(this.w.save())); } catch {} }
  send(m) { this.w.msg('me', m); } close() { this.keep(); this.dead = true; clearInterval(this.tm); clearInterval(this.sv); document.removeEventListener('visibilitychange', this.hide); }
}
export const hasSolo = () => !!store.get('aswar.solo');
