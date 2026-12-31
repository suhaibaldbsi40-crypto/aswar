// The line to the world: a server when there is one, or the same world run inside this page to play alone.
import { World } from '../shared/world.js';
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
export { store };
export const token = () => { let t = store.get('aswar.id'); if (!t || !/^[a-z0-9]{24,40}$/.test(t)) { const a = crypto.getRandomValues(new Uint8Array(16)); t = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('aswar.id', t); } return t; };
export class Online {
  constructor(o) { Object.assign(this, o); this.tries = 0; this.open(); this.pt = setInterval(() => { if (this.ws?.readyState === 1) { if (this.sent && performance.now() - this.sent > 14000) { this.ws.close(); return; } if (!this.sent) this.sent = performance.now(); this.ws.send('{"t":"ping"}'); } }, 3000); }
  open() { clearTimeout(this.rt); const w = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); w.binaryType = 'arraybuffer'; this.sent = 0;
    w.onopen = () => { w.send(JSON.stringify({ t: 'join', id: token(), name: this.name, c: this.cul, lk: this.look, w: this.world || '', v: 1, keep: store.get('aswar.keep.' + (this.world || '')) || undefined })); };
    w.onmessage = e => { if (w !== this.ws) return; if (typeof e.data !== 'string') return this.onmsg(e.data); const m = JSON.parse(e.data); if (m.t === 'pong') { this.ping = performance.now() - this.sent; this.sent = 0; return; } if (m.t === 'keep') { store.set('aswar.keep.' + (this.world || ''), m.d); return; } if (m.t === 'pick') { if (!this.me) { this.onstate('pick', m); return; } } if (m.t === 'no') { this.dead = true; this.onstate('no', m.x); return; } if (m.t === 'hello') { this.me = 1; this.tries = 0; this.onstate('on'); } this.onmsg(m); };
    w.onclose = e => { if (w !== this.ws || this.dead) return; if (e.code === 4001) { this.dead = true; this.onstate('no', 'فتحت اللعبة بمكان ثاني بنفس الاسم، فوقفت هون.'); return; } this.onstate('off'); this.tries++; this.rt = setTimeout(() => this.open(), Math.min(6000, 400 * 1.6 ** this.tries)); }; }
  send(m) { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(JSON.stringify(m)); }
  close() { this.dead = true; clearInterval(this.pt); clearTimeout(this.rt); this.ws?.close(); }
}
export class Solo {
  constructor(o) { Object.assign(this, o); let save = null; if (!o.fresh) try { save = JSON.parse(store.get('aswar.solo') || 'null'); } catch {} if (save?.v !== 1) save = null; this.w = new World(o.map, { save, maxField: o.maxField, plan: { one: 0, many: 45 } }); this.fn = m => { if (m instanceof ArrayBuffer) this.onmsg(m); else { const s = JSON.stringify(m); queueMicrotask(() => { if (!this.dead) this.onmsg(JSON.parse(s)); }); } }; this.w.connect('me', o.name, this.fn, undefined, o.cul, o.look); if (save) this.w.msg('me', { t: 'name', v: o.name }); this.onstate('on'); this.last = performance.now(); this.tm = setInterval(() => this.tick(), 25); this.sv = setInterval(() => this.keep(), 12000); this.hide = () => { if (document.hidden) this.keep(); }; document.addEventListener('visibilitychange', this.hide); }
  tick() { const n = performance.now(); let d = Math.min(.2, (n - this.last) / 1000); if (d < .05) return; this.last = n; if (document.hidden) return; if (this.w.talks.size) return; while (d >= .05) { this.w.tick(.05); d -= .05; } this.last -= d * 1000; }
  keep() { try { store.set('aswar.solo', JSON.stringify(this.w.save())); } catch {} }
  send(m) { this.w.msg('me', m); } close() { this.keep(); this.dead = true; clearInterval(this.tm); clearInterval(this.sv); document.removeEventListener('visibilitychange', this.hide); }
}
export const hasSolo = () => !!store.get('aswar.solo');
