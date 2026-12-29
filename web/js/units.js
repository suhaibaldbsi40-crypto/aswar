// Draws whole armies: every soldier, horse and weapon of one kind goes out in one instanced draw,
// posed on the graphics card from a texture that holds all the animation frames.
import * as THREE from 'three';
export const lite = { on: false };

const SK_PARS = `
  attribute vec4 bi, bw, col; attribute vec4 iPos, iLow, iUp, iC1, iC2;
  uniform highp sampler2D uAnim; uniform float uTX, uUp;
  varying vec4 vCol; varying vec3 vT1, vT2; varying float vLy, vSeed, vHurt, vRnd, vH; varying vec2 vU;
  mat4 fr( float b, float row ) { int y = int( row ), x = int( b ) * 3 + ( y >> 11 ) * int( uTX ); y &= 2047; vec4 a = texelFetch( uAnim, ivec2( x, y ), 0 ), c = texelFetch( uAnim, ivec2( x + 1, y ), 0 ), d = texelFetch( uAnim, ivec2( x + 2, y ), 0 ); return mat4( a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1. ); }
  vec3 anc( float row ) { int y = int( row ); return texelFetch( uAnim, ivec2( int( uTX ) - 3 + ( y >> 11 ) * int( uTX ), y & 2047 ), 0 ).xyz; }
  mat4 sk; `;
const SK_MAIN = `
  {
    mat4 lo = mat4( 0. ), up = mat4( 0. ); float wu = 0.;
    for ( int k = 0; k < 4; k++ ) { float w = bw[ k ]; if ( w <= 0. ) break; float b = bi[ k ];
      if ( b < uUp - .5 ) { mat4 m = fr( b, iLow.x ); if ( iLow.z > .01 ) m = m * ( 1. - iLow.z ) + fr( b, iLow.y ) * iLow.z; lo += m * w; }
      else { mat4 m = fr( b, iUp.x ); if ( iUp.z > .01 ) m = m * ( 1. - iUp.z ) + fr( b, iUp.y ) * iUp.z; up += m * w; wu += w; } }
    if ( wu > 0. ) { vec3 d = mix( anc( iLow.x ), anc( iLow.y ), iLow.z ) - mix( anc( iUp.x ), anc( iUp.y ), iUp.z ); up[ 3 ].xyz += d * wu;
      // the trunk turns and tips over the hips on its own: aiming, looking round, flinching
      float q = floor( fract( iC1.w ) * 1048576. + .5 ), tq = floor( q / 1024. ), tw = ( tq - 512. ) / 512. * 2., pt = ( q - tq * 1024. - 512. ) / 512. * 1.2;
      if ( abs( tw ) + abs( pt ) > .003 ) { float ct = cos( tw ), st = sin( tw ), cq = cos( pt ), sq = sin( pt ); mat3 R = mat3( ct, 0., -st, 0., 1., 0., st, 0., ct ) * mat3( 1., 0., 0., 0., cq, sq, 0., -sq, cq ); vec3 L = mix( anc( iLow.x ), anc( iLow.y ), iLow.z ) * wu; vec3 T = R * ( up[ 3 ].xyz - L ) + L; mat3 M = R * mat3( up ); up = mat4( vec4( M[ 0 ], 0. ), vec4( M[ 1 ], 0. ), vec4( M[ 2 ], 0. ), vec4( T, up[ 3 ].w ) ); } }
    sk = lo + up;
    float c = cos( iPos.w ), s = sin( iPos.w ); mat4 rt = mat4( c, 0., -s, 0., 0., 1., 0., 0., s, 0., c, 0., 0., 0., 0., 1. );
    float P = iLow.w; if ( P != 0. ) { float cp = cos( P ), sp = sin( P ); rt = rt * mat4( 1., 0., 0., 0., 0., cp, sp, 0., 0., -sp, cp, 0., 0., 0., 0., 1. ); }
    float S = iUp.w; rt = rt * mat4( S, 0., 0., 0., 0., S, 0., 0., 0., 0., S, 0., 0., 0., 0., 1. );
    sk = rt * sk; sk[ 3 ].xyz += iPos.xyz;
  }`;

function patch(m, U, depth) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SK_PARS)
      .replace('#include <beginnormal_vertex>', `${SK_MAIN}\n vec3 objectNormal = mat3( sk ) * normal; `)
      .replace('#include <begin_vertex>', `${depth ? SK_MAIN : ''} vec3 transformed = ( sk * vec4( position, 1. ) ).xyz;
        vCol = col; vLy = floor( nl * 127. + .5 ); vRnd = fract( iUp.w * 997. ); vH = bi.x > 18.5 ? 3. : position.y;
        // faces and hands differ from man to man
        if ( iC1.w < 8. ) { float fk = floor( vRnd * 5. ); if ( vLy < 2.5 ) vLy = fk < 3. ? fk : fk + 10.; if ( vLy == 11. && fk == 4. ) vCol.rgb *= vec3( .56, .48, .44 ); } vT1 = iC1.rgb; vT2 = iC2.rgb; vSeed = floor( iC1.w ); vHurt = iC2.w; vU = uv;`)
      .replace('void main() {', 'attribute float nl;\nvoid main() {');
    if (depth) return;
    const L = lite.on; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vCol; varying vec3 vT1, vT2; varying float vLy, vSeed, vHurt, vRnd, vH; varying vec2 vU; uniform sampler2DArray uC, uN, uR; uniform float uMud; vec3 rm; vec2 qU; float qL, wet, mud;
      // simple shield patterns, picked per army
      float emblem( vec2 p, float k ) { p = p * 2. - 1.; if ( k < 1. ) return step( 0., p.x ); if ( k < 2. ) return step( abs( p.x ), .26 ); if ( k < 3. ) return step( abs( p.x ) + abs( p.y ), .62 ) - step( abs( p.x ) + abs( p.y ), .24 ); if ( k < 4. ) return step( 0., p.x * p.y ); if ( k < 5. ) return step( abs( abs( p.x ) * .9 - p.y - .12 ), .2 ); if ( k < 6. ) return step( abs( length( p ) - .52 ), .14 ); if ( k < 7. ) return step( .5, fract( p.x * 1.5 + .25 ) ); return step( abs( p.x + p.y ), .28 ); }`)
      .replace('#include <map_fragment>', `
        qL = floor( vLy + .5 ); qU = vU; vec4 tx = texture( uC, vec3( qU, qL ) ); rm = texture( uR, vec3( qU, qL ) ).rgb;
        vec3 tc = vCol.rgb; float a = vCol.a;
        if ( a > .9 ) tc *= vT1; else if ( a > .6 ) tc *= vSeed > 7.5 ? vT1 : mix( vT1, vT2, emblem( vU, floor( mod( vSeed, 8. ) + .1 ) ) ); else if ( a > .4 ) tc *= vT2;
        diffuseColor.rgb = tx.rgb * tx.rgb * ( tc * tc );
        // dye fades unevenly from coat to coat; dust and mud climb from the hem; wounds stain
        float cl = step( 2.5, qL ) * ( 1. - step( 3.5, qL ) ) + step( 7.5, qL ) * ( 1. - step( 8.5, qL ) ) + step( 14.5, qL ); diffuseColor.rgb *= 1. + cl * ( fract( vRnd * 7.3 ) - .55 ) * .42; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) ) * vec3( 1.08, 1., .86 ), cl * fract( vRnd * 3.7 ) * .30 );
        float gr = texture( uC, vec3( vU * .37 + vRnd * 5., 3. ) ).r, md = ( 1. - smoothstep( -.12, .40 + .3 * fract( vRnd * 11. ), vH + ( gr - .55 ) * 1.1 ) ) * step( .5, uMud ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .17, .125, .08 ) * ( .6 + gr * .6 ), md * .60 );
        float wd = floor( vHurt + .03 ), bl = wd > .5 ? smoothstep( .928 - wd * .0075, .942 - wd * .0075, ${L ? 'fract( gr * 7. + vRnd )' : 'texture( uC, vec3( vU * .23 + vRnd * 3., 10. ) ).r'} * .55 + gr * .55 ) : 0.; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .11, .006, .004 ), bl * .85 ); wet = bl; mud = md;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .5, .03, .02 ), clamp( vHurt - wd, 0., .3 ) * .6 );`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( mix( rm.r, .95, mud * .7 ), .28, wet );')
      .replace('#include <metalnessmap_fragment>', L ? 'float metalnessFactor = rm.g * .45 * ( 1. - max( wet, mud * .7 ) ); diffuseColor.rgb *= 1. + rm.g * .25;' : 'float metalnessFactor = rm.g * .92 * ( 1. - max( wet, mud * .7 ) );')
      .replace('#include <normal_fragment_maps>', L ? '' : `{ vec3 mN = texture( uN, vec3( qU, qL ) ).xyz * 2. - 1.; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( qU ), s1 = dFdy( qU ); vec3 N = normal; vec3 q1p = cross( q1, N ), q0p = cross( N, q0 ); vec3 T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y; float dt = max( dot( T, T ), dot( Bt, Bt ) ); float sc = dt == 0. ? 0. : inversesqrt( dt ); normal = normalize( T * ( mN.x * sc ) + Bt * ( mN.y * sc ) + N * mN.z ); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= rm.b; reflectedLight.indirectSpecular *= rm.b; { float fz = pow( 1. - saturate( dot( normalize( vViewPosition ), normal ) ), 3. ); float cl = 1. - step( .3, rm.g ); reflectedLight.indirectDiffuse *= 1. + cl * fz * 1.1; }');
  };
  m.customProgramCacheKey = () => (depth ? 'ud' : 'uc') + lite.on;
  return m;
}

// a file, asked for again if the line drops
export async function grab(url, kind) { for (let i = 0; ; i++) try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url + ' ' + r.status); if (kind !== 'packed') return await r[kind](); const t = atob(await r.text()), d = new Uint8Array(t.length); for (let k = 0; k < d.length; k++) d[k] = t.charCodeAt(k); return d.buffer; } catch (e) { if (i >= 4) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** i)); } }
export async function arrayTex(url, cols, rows, N, srgb, aniso) {
  const b = await grab(url, 'blob'); const im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const n = Math.round(im.width / cols), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); const d = new Uint8Array(N * N * 4 * cols * rows);
  for (let i = 0; i < cols * rows; i++) { g.drawImage(im, (i % cols) * n, Math.floor(i / cols) * n, n, n, 0, 0, N, N); d.set(g.getImageData(0, 0, N, N).data, i * N * N * 4); }
  im.close?.(); const t = new THREE.DataArrayTexture(d, N, N, cols * rows); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

export async function loadUnits(base = 'assets/', q = { tex: 512, aniso: 4 }) {
  const x = lite.on ? '_s' : ''; const U = {}; const [c, r, n] = await Promise.all(['units_c', 'units_r', ...(lite.on ? [] : ['units_n'])].map((f, i) => arrayTex(base + f + (i ? x : '') + '.webp', 4, 4, lite.on && !i ? 512 : q.tex, 0, q.aniso)));
  const sets = {};
  for (const f of ['units', 'horse']) {
    const [meta, bin] = await Promise.all([grab(base + f + x + '.json', 'json'), grab(base + f + x + '.txt', 'packed')]);
    const t = new THREE.DataTexture(new Uint16Array(bin, meta.anim, meta.tx * (meta.cols || 1) * (meta.maxr || meta.rows) * 4), meta.tx * (meta.cols || 1), meta.maxr || meta.rows, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    const u = { uAnim: { value: t }, uTX: { value: meta.tx }, uUp: { value: meta.up }, uMud: { value: f === 'units' ? 1 : 0 }, uC: { value: c }, uN: { value: n || r }, uR: { value: r } };
    const mat = patch(new THREE.MeshStandardMaterial({ side: THREE.FrontSide }), u), dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, true);
    sets[f] = { meta, bin, mat, dep, clips: meta.clips };
  }
  return sets;
}
// each people's clothes come in a file of their own, asked for when some of them are about to be seen
const packs = {}; let packBase = 'assets/';
export function loadPeople(sets, list) {
  return Promise.all([...new Set(list)].filter(c => c && c in PEO).map(c => packs[c] ??= (async () => { const x = lite.on ? '_s' : ''; const [m, bin] = await Promise.all([grab(packBase + 'cul_' + c + x + '.json', 'json'), grab(packBase + 'cul_' + c + x + '.txt', 'packed')]); for (const k in m.meshes) { for (const l of m.meshes[k]) l.bin = bin; sets.units.meta.meshes[k] = m.meshes[k]; } })().catch(e => { delete packs[c]; console.warn('people', c, e.message); })));
}
const PEO = { r: 1, s: 1, j: 1, m: 1, b: 1 }, STAND = { a: 'levy', b: 'spear', c: 'guard', d: 'knight' };
function geometry(set, L) {
  const b = L.bin || set.bin, g = new THREE.InstancedBufferGeometry();
  const nl = new Int8Array(b, L.n, L.v * 4), ib = new THREE.InterleavedBuffer(nl, 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, L.p, L.v * 3), 3));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('nl', new THREE.InterleavedBufferAttribute(ib, 1, 3, true));
  g.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(b, L.u, L.v * 2), 2));
  g.setAttribute('bi', new THREE.BufferAttribute(new Uint8Array(b, L.bi, L.v * 4), 4)); g.setAttribute('bw', new THREE.BufferAttribute(new Uint8Array(b, L.bw, L.v * 4), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(b, L.c, L.v * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, L.i, L.ni), 1)); return g;
}
const twistBits = (t, p) => ((Math.max(1, Math.min(1023, Math.round(t / 2 * 512) + 512))) * 1024 + Math.max(1, Math.min(1023, Math.round(p / 1.2 * 512) + 512))) / 1048576;
const AT = ['iPos', 'iLow', 'iUp', 'iC1', 'iC2'];
const BODY = new Set(['hero2', 'levy', 'spear', 'guard', 'archer', 'marks', 'rider', 'knight', 'hero', 'man', 'woman']);
export class Units {
  constructor(sets, scene, max = 220) { this.sets = sets; this.scene = scene; this.max = max; this.b = {}; this.shadowLod = 0; }
  // sh: a plainer twin that only throws the shadow
  bucket(set, name, lod, sh) {
    const k = (sh ? '~' : '') + name + lod; let o = this.b[k]; if (o) return o; const S = this.sets[set], ls = S.meta.meshes[name]; const g = geometry(S, ls[Math.min(lod, ls.length - 1)]);
    const d = new Float32Array(this.max * 20), ib = new THREE.InstancedInterleavedBuffer(d, 20, 1); ib.setUsage(THREE.DynamicDrawUsage); AT.forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
    const m = new THREE.Mesh(g, S.mat); m.customDepthMaterial = S.dep; m.frustumCulled = false; m.castShadow = !!sh; m.receiveShadow = !sh; o = this.b[k] = { m, d, ib, g, n: 0 }; if (sh) { m.onBeforeShadow = () => { g.instanceCount = o.n; }; m.onBeforeRender = () => { g.instanceCount = 0; }; } this.scene.add(m); return o;
  }
  begin() { for (const k in this.b) this.b[k].n = 0; }
  // u: {x,y,z,yaw,pitch,scale, l0,l1,lk, u0,u1,uk, c1:[r,g,b], c2, em, hurt}
  add(set, name, lod, u) {
    // far off, or while their file is on its way, one plain figure stands in for all
    if (set === 'units' && name[0] in PEO && !BODY.has(name)) { const bd = name[1] === '_', hd = !bd && name[1] < 'a'; if ((bd || hd) && (lod > 2 || !this.sets.units.meta.meshes[name])) { if (lod < 3) loadPeople(this.sets, [name[0]]); name = bd ? STAND[name[2]] : 'hCone'; } }
    const body = set === 'horse' || name[1] === '_' || BODY.has(name); this.put(this.bucket(set, name, lod), u); if (lod < 3 && (body || lod < 1)) this.put(this.bucket(set, name, 2, 1), u);
  }
  put(o, u) {
    if (o.n >= this.max) return; const d = o.d, i = o.n++ * 20;
    d[i] = u.x; d[i + 1] = u.y; d[i + 2] = u.z; d[i + 3] = u.yaw; d[i + 4] = u.l0; d[i + 5] = u.l1; d[i + 6] = u.lk; d[i + 7] = u.pitch || 0; d[i + 8] = u.u0; d[i + 9] = u.u1; d[i + 10] = u.uk; d[i + 11] = u.scale || 1;
    d[i + 12] = u.c1[0]; d[i + 13] = u.c1[1]; d[i + 14] = u.c1[2]; d[i + 15] = (u.em || 0) + twistBits(u.tw || 0, u.tp || 0); d[i + 16] = u.c2[0]; d[i + 17] = u.c2[1]; d[i + 18] = u.c2[2]; d[i + 19] = u.hurt || 0;
  }
  end() { for (const k in this.b) { const o = this.b[k]; o.g.instanceCount = o.n; o.m.visible = o.n > 0; if (o.n) { o.ib.clearUpdateRanges(); o.ib.addUpdateRange(0, o.n * 20); o.ib.needsUpdate = true; } } }
  dispose() { for (const k in this.b) { this.scene.remove(this.b[k].m); this.b[k].g.dispose(); } this.b = {}; }
}
// where a point fixed to a bone of the trunk or arms is, for a figure as last drawn (o) or at another frame of its upper clip
export class Bones {
  constructor(set) { this.tx = set.meta.tx; this.w = this.tx * (set.meta.cols || 1); this.H = new Uint16Array(set.bin, set.meta.anim, this.w * (set.meta.maxr || set.meta.rows) * 4); this.t = [0, 0, 0]; this.q = [0, 0, 0]; }
  raw(row, b, p, o) { const H = this.H, f = THREE.DataUtils.fromHalfFloat; for (let k = 0; k < 3; k++) { const i = this.i(row, b * 3 + k); o[k] = f(H[i]) * p[0] + f(H[i + 1]) * p[1] + f(H[i + 2]) * p[2] + f(H[i + 3]); } return o; }
  i(row, x) { return ((row & 2047) * this.w + (row >> 11) * this.tx + x) * 4; }
  anc(row, k) { return THREE.DataUtils.fromHalfFloat(this.H[this.i(row, this.tx - 3) + k]); }
  at(o, b, p, out, f0 = o.u0, f1 = o.u1, fk = o.uk) { const A = this.raw(f0, b, p, this.t), B = this.raw(f1, b, p, this.q), v = [0, 0, 0], L = [0, 0, 0]; for (let k = 0; k < 3; k++) { L[k] = this.anc(o.l0, k) * (1 - o.lk) + this.anc(o.l1, k) * o.lk; v[k] = A[k] * (1 - fk) + B[k] * fk - (this.anc(f0, k) * (1 - fk) + this.anc(f1, k) * fk); }
    const cq = Math.cos(o.tp || 0), sq = Math.sin(o.tp || 0), ct = Math.cos(o.tw || 0), st = Math.sin(o.tw || 0); let x = v[0], y = cq * v[1] - sq * v[2], z = sq * v[1] + cq * v[2]; [x, z] = [ct * x + st * z, -st * x + ct * z]; x += L[0]; y += L[1]; z += L[2]; const s = o.scale || 1, P = o.pitch || 0, cp = Math.cos(P), sp = Math.sin(P); x *= s; y *= s; z *= s; [y, z] = [cp * y - sp * z, sp * y + cp * z]; const c = Math.cos(o.yaw), n = Math.sin(o.yaw); out[0] = o.x + c * x + n * z; out[1] = o.y + y; out[2] = o.z - n * x + c * z; return out; }
}
// frame pair for a clip at time t
export function clipAt(c, t, out, a = 'l') { let f = t / c.d * c.n; if (c.loop) f = ((f % c.n) + c.n) % c.n; else f = Math.min(c.n - 1.001, Math.max(0, f)); const i = Math.floor(f); out[a + '0'] = c.s + i; out[a + '1'] = c.s + Math.min(i + 1, c.n); out[a + 'k'] = f - i; return out; }
