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
    sk = rt * sk; { vec2 g = fract( iLow.xy ); g = ( g - step( .5, g ) ) * 2.; if ( g.x != 0. || g.y != 0. ) for ( int c = 0; c < 4; c++ ) sk[ c ].y += dot( g, sk[ c ].xz ); } // on a slope the feet stand on the slope
    sk[ 3 ].xyz += iPos.xyz;
  }`;

function patch(m, U, depth, horse, hero) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SK_PARS)
      .replace('#include <beginnormal_vertex>', `${SK_MAIN}\n vec3 objectNormal = mat3( sk ) * normal; `)
      .replace('#include <begin_vertex>', `${depth ? SK_MAIN : ''} vec3 transformed = ( sk * vec4( position, 1. ) ).xyz;
        vCol = col; vLy = floor( nl * 127. + .5 ); vRnd = fract( iUp.w * 997. ); vH = bi.x > 18.5 ? 3. : position.y;
        // faces and hands differ from man to man
        if ( ${horse || hero ? 'false' : 'iC1.w < 8.'} ) { float fk = floor( vRnd * 5. ); if ( vLy < 2.5 ) vLy = fk < 3. ? fk : fk + 10.; if ( vLy == 11. && fk == 4. ) vCol.rgb *= vec3( .56, .48, .44 ); } vT1 = iC1.rgb; vT2 = iC2.rgb; vSeed = floor( iC1.w ); vHurt = iC2.w; vU = uv;`)
      .replace('void main() {', 'attribute float nl;\nvoid main() {');
    if (depth) return;
    if (horse) {
      // the horse has a picture of its own: its colours, and beside them what is cloth, coat and metal; far off the points carry the same things
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vCol; varying vec3 vT1, vT2; varying float vLy; varying vec2 vU; uniform sampler2DArray uC; vec3 mk;`)
        .replace('#include <map_fragment>', `vec3 tx; if ( vLy > .5 ) { tx = vCol.rgb; mk = vec3( vCol.a, vU ); } else { tx = texture( uC, vec3( vU, 0. ) ).rgb * vCol.rgb; mk = texture( uC, vec3( vU, 1. ) ).rgb; }
          diffuseColor.rgb = tx * tx * mix( vec3( 1. ), vT2 * vT2 * 1.1, mk.r ) * mix( vec3( 1. ), vT1 * 1.15, mk.g );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( mix( .66, .54, mk.g ), .94, mk.r ); roughnessFactor = mix( roughnessFactor, .36, mk.b );')
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor = mk.b * ${lite.on ? '.35' : '.75'};`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float fz = pow( 1. - saturate( dot( normalize( vViewPosition ), normal ) ), 3. ); reflectedLight.indirectDiffuse *= 1. + ( 1. - mk.b ) * fz * .8; }');
      return;
    }
    if (hero) {
      // the players' characters: a picture of their own; beside it what is cloak (it can be dyed), how rough and how much metal; and the small relief
      const L = lite.on; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vT1, vT2; varying float vSeed, vHurt, vRnd, vH; varying vec2 vU; uniform sampler2DArray uC, uN; uniform vec4 uCk[ 18 ], uAc[ 18 ], uMt[ 18 ]; vec3 mk; float wet;
        float h2( vec2 p ) { return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 4375.5 ); } float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + 1. ), f.x ), f.y ); }`)
        .replace('#include <map_fragment>', `vec3 tx = texture( uC, vec3( vU, 0. ) ).rgb; mk = texture( uC, vec3( vU, 1. ) ).rgb; diffuseColor.rgb = tx * tx * 1.12;
          int ls = int( clamp( vSeed + .5, 0., 17. ) ); vec4 ck = uCk[ ls ], ac = uAc[ ls ], mt = uMt[ ls ]; float hi = max( tx.r, max( tx.g, tx.b ) ), lw = min( tx.r, min( tx.g, tx.b ) ), sa = ( hi - lw ) / max( hi, .02 );
          if ( mt.w > .5 ) { float g = ( 1. - smoothstep( .10, .26, sa ) ) * smoothstep( .14, .34, hi ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * mt.rgb, max( g, mk.b * .9 ) ); }
          if ( ac.w > .5 ) { float g = max( smoothstep( .46, .62, ( tx.r - max( tx.g, tx.b ) ) / max( tx.r, .02 ) ), smoothstep( .10, .26, ( tx.b - tx.r ) / max( tx.b, .02 ) ) ) * ( 1. - mk.b ); diffuseColor.rgb = mix( diffuseColor.rgb, ac.rgb * ( .22 + 4.6 * hi * hi ), g ); }
          if ( ck.w > .5 ) diffuseColor.rgb = mix( diffuseColor.rgb, ck.rgb * ( .35 + 7.5 * dot( tx * tx, vec3( .3, .5, .2 ) ) ), smoothstep( .3, .7, mk.r ) );
          float wd = floor( vHurt + .03 ), gr = ns( vU * 26. ) * .55 + ns( vU * 74. ) * .45, bl = wd > .5 ? smoothstep( .80 - wd * .035, .84 - wd * .035, gr ) : 0.; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .11, .006, .004 ), bl * .85 ); wet = bl;
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .5, .03, .02 ), clamp( vHurt - wd, 0., .3 ) * .6 );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( clamp( mk.g, .3, 1. ), .28, wet );')
        .replace('#include <metalnessmap_fragment>', L ? 'float metalnessFactor = mk.b * .4 * ( 1. - wet ); diffuseColor.rgb *= 1. + mk.b * .35;' : 'float metalnessFactor = mk.b * .8 * ( 1. - wet ); diffuseColor.rgb *= 1. + mk.b * .55;')
        .replace('#include <normal_fragment_maps>', L ? '' : `{ vec3 mN = texture( uN, vec3( vU, 0. ) ).xyz * 2. - 1.; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vU ), s1 = dFdy( vU ); vec3 N = normal; vec3 q1p = cross( q1, N ), q0p = cross( N, q0 ); vec3 T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y; float dt = max( dot( T, T ), dot( Bt, Bt ) ); float sc = dt == 0. ? 0. : inversesqrt( dt ); normal = normalize( T * ( mN.x * sc ) + Bt * ( mN.y * sc ) + N * mN.z ); }`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float fz = pow( 1. - saturate( dot( normalize( vViewPosition ), normal ) ), 3. ); reflectedLight.indirectDiffuse *= 1. + ( 1. - mk.b ) * fz * .9; }');
      return;
    }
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
  m.customProgramCacheKey = () => (depth ? 'ud' : horse ? 'uh' : hero ? 'ue' : 'uc') + lite.on;
  return m;
}

// ---- the armies travel as small differences, deflated; here the arrays are put together again (tools/pack.mjs is the other half)
async function inflate(d) { if (typeof DecompressionStream === 'function') try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch {} return inflateSlow(d); }
// for a browser without that: plain inflate
export function inflateSlow(d) {
  let o = new Uint8Array(d.length * 5), n = 0, p = 0, b = 0, c = 0; const need = k => { if (n + k > o.length) { const q = new Uint8Array(Math.max(o.length * 2, n + k)); q.set(o); o = q; } }, bits = k => { while (c < k) { b |= d[p++] << c; c += 8; } const v = b & ((1 << k) - 1); b >>>= k; c -= k; return v; };
  const tree = L => { const cn = new Uint16Array(16), of = new Uint16Array(16), sy = new Uint16Array(L.length); for (const l of L) cn[l]++; cn[0] = 0; for (let i = 1; i < 16; i++) of[i] = of[i - 1] + cn[i - 1]; L.forEach((l, i) => { if (l) sy[of[l]++] = i; }); return { cn, sy }; }, read = t => { let k = 0, f = 0, x = 0; for (let l = 1; l < 16; l++) { k |= bits(1); const q = t.cn[l]; if (k - q < f) return t.sy[x + k - f]; x += q; f = (f + q) << 1; k <<= 1; } throw new Error('inflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let end = 0; !end;) { end = bits(1); const ty = bits(2); if (ty === 0) { b = c = 0; const l = d[p] | d[p + 1] << 8; p += 4; need(l); o.set(d.subarray(p, p + l), n); n += l; p += l; continue; } let lt, dt; if (ty === 1) { lt = tree([...Array(288)].map((_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); dt = tree(Array(30).fill(5)); } else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < hc; i++) cl[OR[i]] = bits(3); const ct = tree(cl), L = []; while (L.length < hl + hd) { const s = read(ct); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (k--) L.push(v); } } lt = tree(L.slice(0, hl)); dt = tree(L.slice(hl)); }
    for (;;) { const s = read(lt); if (s === 256) break; if (s < 256) { need(1); o[n++] = s; continue; } const l = LB[s - 257] + bits(LX[s - 257]), q = read(dt), f = DB[q] + bits(DX[q]); need(l); for (let i = 0; i < l; i++, n++) o[n] = o[n - f]; } }
  return o.slice(0, n);
}
const uz = v => v >>> 1 ^ -(v & 1);
export function unpackMeshes(m, buf) {
  const s = new Uint8Array(buf), out = new ArrayBuffer(m.len); let at = 0;
  for (const k in m.meshes) for (const l of m.meshes[k]) {
    const n = l.v, P = new Float32Array(out, l.p, n * 3), N = new Uint8Array(out, l.n, n * 4), T = new Uint16Array(out, l.u, n * 2), I = new Uint16Array(out, l.i, l.ni);
    for (let c = 0; c < 3; c++, at += n * 2) for (let i = 0, v = 0; i < n; i++) P[i * 3 + c] = (v = v + uz(s[at + i] << 8 | s[at + n + i]) << 16 >> 16) / l.s;
    for (let c = 0; c < 4; c++, at += n) for (let i = 0, v = 0; i < n; i++) N[i * 4 + c] = v += uz(s[at + i]);
    for (let c = 0; c < 2; c++, at += n * 2) for (let i = 0, v = 0; i < n; i++) T[i * 2 + c] = v += uz(s[at + i] << 8 | s[at + n + i]);
    for (const f of ['bi', 'bw', 'c']) { const B = new Uint8Array(out, l[f], n * 4); for (let c = 0; c < 4; c++, at += n) for (let i = 0, v = 0; i < n; i++) B[i * 4 + c] = f === 'c' ? v += uz(s[at + i]) : s[at + i]; }
    for (let i = 0, h = 0, q = l.ni; i < q; i++) { const v = I[i] = h - (s[at + i] << 8 | s[at + q + i]); if (v === h) h++; } at += l.ni * 2;
  }
  return out;
}
let halves; const half = v => { if (!halves) { halves = new Uint16Array(65536); for (let i = 0; i < 65536; i++) halves[i] = THREE.DataUtils.toHalfFloat((i << 16 >> 16) / 8192); } return halves[v & 65535]; };
export function unpackAnim(m, buf) {
  const s = new Uint8Array(buf), mr = m.maxr || m.rows, cols = m.cols || 1, w = m.tx * 4, n = m.rows, H = new Uint16Array(w * cols * mr), T = n * w; let at = 0;
  for (let k = 0; k < w; k++) for (let r = 0, a = 0, b = 0; r < n; r++, at++) { const v = (uz(s[at] << 8 | s[T + at]) + a + (a - b >> 1)) << 16 >> 16; b = r ? a : v; a = v; H[(r % mr) * w * cols + (r / mr | 0) * w + k] = half(v); }
  return H;
}
// a file, asked for again if the line drops
// packed files come as letters on the page and as plain bytes from a server; what they hold is listed in one file for all of a kind
let list = null; const listOf = (f, k) => (list ??= grab(packBase + 'meta.json', 'json').catch(e => { list = null; throw e; })).then(j => k ? j[f][k] : j[f]);
export async function grab(url, kind) { for (let i = 0; ; i++) try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url + ' ' + r.status); if (kind !== 'packed') return await r[kind](); let d = new Uint8Array(await r.arrayBuffer()); if (d.subarray(0, 64).every(c => c > 64 && c < 91 || c > 96 && c < 123 || c > 46 && c < 58 || c === 43 || c === 61)) { const t = atob(new TextDecoder().decode(d)); d = new Uint8Array(t.length); for (let k = 0; k < d.length; k++) d[k] = t.charCodeAt(k); } return (await inflate(d)).buffer; } catch (e) { if (i >= 4) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** i)); } }
export async function arrayTex(url, cols, rows, N, srgb, aniso) {
  const b = await grab(url, 'blob'); const im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const n = Math.round(im.width / cols), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); const d = new Uint8Array(N * N * 4 * cols * rows);
  for (let i = 0; i < cols * rows; i++) { g.drawImage(im, (i % cols) * n, Math.floor(i / cols) * n, n, n, 0, 0, N, N); d.set(g.getImageData(0, 0, N, N).data, i * N * N * 4); }
  im.close?.(); c.width = c.height = 0; const t = new THREE.DataArrayTexture(d, N, N, cols * rows); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t;
}

export async function loadUnits(base = 'assets/', q = { tex: 512, aniso: 4 }) {
  const x = lite.on ? '_s' : ''; const U = {}; const [c, r, n] = await Promise.all(['units_c', 'units_r', ...(lite.on ? [] : ['units_n'])].map((f, i) => arrayTex(base + f + (i ? x : '') + '.webp', 4, 4, lite.on && !i ? 512 : q.tex, 0, q.aniso)));
  const sets = {}, hp = arrayTex(base + 'horse_c' + x + '.webp', 2, 1, lite.on ? 768 : q.tex > 512 ? 1536 : 1024, 0, Math.max(2, q.aniso));
  for (const f of ['units', 'horse']) {
    const [meta, raw, an] = await Promise.all([listOf(f + x), grab(base + f + x + '.txt', 'packed'), grab(base + f + '_a.txt', 'packed')]), bin = unpackMeshes(meta, raw);
    const anim = unpackAnim(meta, an), t = new THREE.DataTexture(anim, meta.tx * (meta.cols || 1), meta.maxr || meta.rows, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    const u = { uAnim: { value: t }, uTX: { value: meta.tx }, uUp: { value: meta.up }, uMud: { value: f === 'units' ? 1 : 0 }, uC: { value: f === 'horse' ? await hp : c }, uN: { value: n || r }, uR: { value: r } };
    const mat = patch(new THREE.MeshStandardMaterial({ side: f === 'horse' ? THREE.DoubleSide : THREE.FrontSide }), u, false, f === 'horse'), dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, true);
    sets[f] = { meta, bin, anim, mat, dep, tex: t, clips: meta.clips };
  }
  return sets;
}
// each people's clothes come in a file of their own, asked for when some of them are about to be seen
const packs = {}; let packBase = 'assets/';
export function loadPeople(sets, list) {
  return Promise.all([...new Set(list)].filter(c => c && c in PEO).map(c => packs[c] ??= (async () => { const x = lite.on ? '_s' : ''; const [m, raw] = await Promise.all([listOf('peoples' + x, c), grab(packBase + 'cul_' + c + x + '.txt', 'packed')]), bin = unpackMeshes(m, raw); for (const k in m.meshes) { for (const l of m.meshes[k]) l.bin = bin; sets.units.meta.meshes[k] = m.meshes[k]; } })().catch(e => { delete packs[c]; console.warn('people', c, e.message); })));
}
// ---- the four characters the players choose from, each in a file of its own
const heroes = {};
// ten characters out of four figures. m: which figure; ck: dye of the cloak, ac: of the coloured cloth, mt: of the bright metal; hat: what he wears when he has no helmet of his own on
export const SKIN = {
  h1: { m: 'h1' }, h2: { m: 'h2' }, h3: { m: 'h3', hat: 'jHood' }, h4: { m: 'h4' }, h5: { m: 'h2', ck: [.50, .34, .17], hat: 'rVeil' },
  h6: { m: 'h1', ac: [.02, .30, .13], mt: [1.25, .82, .30], hat: 'rGold' }, h7: { m: 'h4', ac: [.42, .02, .02], mt: [.16, .16, .19], hat: 'mCrest' }, h8: { m: 'h2', ck: [.62, .66, .72], ac: [.10, .22, .42], hat: 'sFur' },
  h9: { m: 'h3', ac: [.46, .04, .03], mt: [1.05, .55, .30], hat: 'jSall' }, h10: { m: 'h4', ac: [.62, .58, .50], mt: [.86, .56, .30], hat: 'rSpike' },
};
export const heroMesh = k => SKIN[k]?.m || k, heroEm = k => 7 + +k.slice(1);
const DYE = q => [...Array(18)].map((_, i) => { const v = SKIN['h' + (i - 7)]?.[q]; return new THREE.Vector4(...(v || [0, 0, 0]), v ? 1 : 0); });
export function loadHero(sets, k, q) {
  k = heroMesh(k); return heroes[k] ??= (async () => { const [m, raw, c, n] = await Promise.all([listOf('heroes', k), grab(packBase + k + '.txt', 'packed'), arrayTex(packBase + k + '.webp', 2, 1, lite.on ? 512 : 1024, 0, 4), lite.on ? null : arrayTex(packBase + k + '_n.webp', 1, 1, 1024, 0, 4)]), bin = unpackMeshes(m, raw), U = sets.units;
    const u = { uAnim: { value: U.tex }, uTX: { value: U.meta.tx }, uUp: { value: U.meta.up }, uC: { value: c }, uN: { value: n || c }, uCk: { value: DYE('ck') }, uAc: { value: DYE('ac') }, uMt: { value: DYE('mt') } }, mk = (M, d) => patch(M, u, d, false, true);
    m.meshes[k + 'r'] = m.meshes[k].map(l => seated(l, bin)); sets[k] = { dyed: 1, meta: { ...U.meta, meshes: m.meshes }, bin, anim: U.anim, clips: U.clips, mat: mk(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), false), dep: mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), true) }; return sets[k];
  })().catch(e => { delete heroes[k]; console.warn('character', k, e.message); });
}
// the same figure cut for the saddle: the cloak lies over the horse's back, the belted sword hangs along its side
function seated(L, bin) {
  const P = new Float32Array(new Float32Array(bin, L.p, L.v * 3)), bi = new Uint8Array(new Uint8Array(bin, L.bi, L.v * 4)), bw = new Uint8Array(new Uint8Array(bin, L.bw, L.v * 4)), c = new Uint8Array(bin, L.c, L.v * 4);
  for (let i = 0; i < L.v; i++) { const f = c[i * 4 + 3], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (f === 60 && y < 1.06) { const d = 1.06 - y, ax = Math.abs(x), k = Math.min(1, d / .22), s = Math.max(0, ax - .22) * k; P[i * 3] = Math.sign(x) * (Math.min(ax, .22) + s * .42 + Math.max(0, ax - .22) * (1 - k)); P[i * 3 + 1] = 1.06 - .06 * k - Math.max(0, d - .22) * .16 - s * 1.0; P[i * 3 + 2] = Math.min(z, -.13) * k + z * (1 - k) - Math.max(0, d - .06) * .92; bi.set([0, 0, 0, 0], i * 4); bw.set([255, 0, 0, 0], i * 4); }
    else if (f === 180 && y < .95) { const s = Math.sign(x), a = .80, dy = y - .95, dz = z - .02, ca = Math.cos(a), sa = Math.sin(a); P[i * 3 + 1] = .95 + dy * ca + dz * sa; P[i * 3 + 2] = .02 - dy * sa + dz * ca; P[i * 3] = x + s * Math.max(0, .95 - y) * .18; bi.set([0, 0, 0, 0], i * 4); bw.set([255, 0, 0, 0], i * 4); } }
  return { ...L, P, BI: bi, BW: bw };
}
// a figure without some of its parts, or only some of them: name@part. A character in armour is his own head on an armoured body
const CUT = { head: b => b === 10 || b === 9, under: b => b === 10 || b === 9, body: (b, own) => own || b !== 10, legs: b => b === 2 || b === 3 || b === 5 || b === 6, hands: b => b === 13 || b === 14 || b === 17 || b === 18, handR: b => b === 17 || b === 18, trunk: b => b !== 10 && b !== 2 && b !== 3 && b !== 5 && b !== 6 };
function cut(L, b, part, own) {
  const keep = CUT[part], bi = L.BI || new Uint8Array(b, L.bi, L.v * 4), bw = L.BW || new Uint8Array(b, L.bw, L.v * 4), I = new Uint16Array(b, L.i, L.ni), ok = new Uint8Array(L.v), out = [];
  for (let i = 0; i < L.v; i++) { let m = 0; for (let k = 1; k < 4; k++) if (bw[i * 4 + k] > bw[i * 4 + m]) m = k; ok[i] = keep(bi[i * 4 + m], own) ? 1 : 0; }
  for (let i = 0; i < L.ni; i += 3) { const n = ok[I[i]] + ok[I[i + 1]] + ok[I[i + 2]]; if (part === 'head' || part === 'under' || part === 'hands' || part === 'handR' || part === 'legs' ? n === 3 : n > 0) out.push(I[i], I[i + 1], I[i + 2]); }
  return new Uint16Array(out);
}
// the characters' heads are set on the soldiers' necks, to the size the helmets are made for; under a helmet the hair is pressed flat
function fitted(L, b, part) {
  const P = new Float32Array(L.P || new Float32Array(b, L.p, L.v * 3)), bi = L.BI || new Uint8Array(b, L.bi, L.v * 4); let top = 0, z0 = 9, z1 = -9; for (let i = 0; i < L.v; i++) if (bi[i * 4] === 10) { top = Math.max(top, P[i * 3 + 1]); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); }
  const s = .95, cz = (z0 + z1) / 2, U = part === 'under'; for (let i = 0; i < L.v; i++) { let x = P[i * 3] * s, y = 1.79 + (P[i * 3 + 1] - top) * s, z = .052 + (P[i * 3 + 2] - cz) * s; if (U) { const k = Math.min(1, Math.max(0, (y - 1.62) / .05)); if (z < .1) x = x * (1 - k) + Math.max(-.083, Math.min(.083, x)) * k; y = Math.min(y, 1.768); z = Math.max(z, -.058); if (y > 1.70) z = Math.min(z, .165); } P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
  return P;
}
// the soldier's own neck and jaw stay under it, drawn in, so that nothing is hollow
function stump(L, b) { const P = new Float32Array(new Float32Array(b, L.p, L.v * 3)), bi = new Uint8Array(b, L.bi, L.v * 4); for (let i = 0; i < L.v; i++) if (bi[i * 4] === 10) { const y = P[i * 3 + 1], k = Math.min(1, Math.max(0, (y - 1.55) / .03)); P[i * 3] *= 1 - .36 * k; P[i * 3 + 2] = P[i * 3 + 2] * (1 - k) + (.045 + (P[i * 3 + 2] - .05) * .28) * k; P[i * 3 + 1] = 1.55 + (y - 1.55) * (y > 1.55 ? .5 : 1); } return P; }
// weapons are drawn in the space of the hand that holds them: a pair is one blade made shorter, and its mirror image for the left hand
function inHand(L, b, part) { const P = new Float32Array(new Float32Array(b, L.p, L.v * 3)), l = part === 'left'; for (let i = 0; i < L.v; i++) { if (l) P[i * 3] *= -1; if (P[i * 3 + 2] > .1) P[i * 3 + 2] = .1 + (P[i * 3 + 2] - .1) * .80; } const N = new Int8Array(new Int8Array(b, L.n, L.v * 4)), I = new Uint16Array(new Uint16Array(b, L.i, L.ni)), B = new Uint8Array(L.v * 4); for (let i = 0; i < L.v; i++) { B[i * 4] = l ? 20 : 19; if (l) N[i * 4] = -N[i * 4]; } if (l) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return { P, N, I, B }; }
const PEO = { r: 1, s: 1, j: 1, m: 1, b: 1 }, STAND = { a: 'levy', b: 'spear', c: 'guard', d: 'knight' };
function geometry(set, L, part) {
  const b = L.bin || set.bin, g = new THREE.InstancedBufferGeometry();
  const hand = part === 'left' || part === 'short' ? inHand(L, b, part) : null, nl = hand?.N || new Int8Array(b, L.n, L.v * 4), ib = new THREE.InterleavedBuffer(nl, 4);
  g.setAttribute('position', new THREE.BufferAttribute(hand ? hand.P : (part === 'head' || part === 'under') && L.v > 1000 ? fitted(L, b, part) : part === 'body' && !set.dyed ? stump(L, b) : L.P || new Float32Array(b, L.p, L.v * 3), 3));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('nl', new THREE.InterleavedBufferAttribute(ib, 1, 3, true));
  g.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(b, L.u, L.v * 2), 2));
  g.setAttribute('bi', new THREE.BufferAttribute(hand?.B || L.BI || new Uint8Array(b, L.bi, L.v * 4), 4)); g.setAttribute('bw', new THREE.BufferAttribute(L.BW || new Uint8Array(b, L.bw, L.v * 4), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(b, L.c, L.v * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(hand ? hand.I : part ? cut(L, b, part, !set.dyed) : new Uint16Array(b, L.i, L.ni), 1)); return g;
}
const twistBits = (t, p) => ((Math.max(1, Math.min(1023, Math.round(t / 2 * 512) + 512))) * 1024 + Math.max(1, Math.min(1023, Math.round(p / 1.2 * 512) + 512))) / 1048576;
const AT = ['iPos', 'iLow', 'iUp', 'iC1', 'iC2'];
const HERO = new Set(Object.keys(SKIN)), BODY = new Set(['hero2', 'levy', 'spear', 'guard', 'archer', 'marks', 'rider', 'knight', 'hero', 'man', 'woman']);
export class Units {
  constructor(sets, scene, max = 220) { this.sets = sets; this.scene = scene; this.max = max; this.b = {}; this.shadowLod = 0; }
  // sh: a plainer twin that only throws the shadow
  bucket(set, name, lod, sh) {
    const k = (sh ? '~' : '') + name + lod; let o = this.b[k]; if (o) return o; const S = this.sets[set], [nm, part] = name.split('@'), ls = S.meta.meshes[nm]; const g = geometry(S, ls[Math.min(lod, ls.length - 1)], part);
    const d = new Float32Array(this.max * 20), ib = new THREE.InstancedInterleavedBuffer(d, 20, 1); ib.setUsage(THREE.DynamicDrawUsage); AT.forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
    const m = new THREE.Mesh(g, S.mat); m.customDepthMaterial = S.dep; m.frustumCulled = false; m.castShadow = !!sh; m.receiveShadow = !sh; o = this.b[k] = { m, d, ib, g, n: 0 }; if (sh) { m.onBeforeShadow = () => { g.instanceCount = o.n; }; m.onBeforeRender = () => { g.instanceCount = 0; }; } this.scene.add(m); return o;
  }
  begin() { for (const k in this.b) this.b[k].n = 0; }
  // u: {x,y,z,yaw,pitch,scale, l0,l1,lk, u0,u1,uk, c1:[r,g,b], c2, em, hurt}
  add(set, name, lod, u) {
    // far off, or while their file is on its way, one plain figure stands in for all
    if (set === 'units' && name[0] in PEO && !BODY.has(name)) { const bd = name[1] === '_', hd = !bd && name[1] < 'a'; if ((bd || hd) && (lod > 2 || !this.sets.units.meta.meshes[name.split('@')[0]])) { if (lod < 3) loadPeople(this.sets, [name[0]]); name = bd ? STAND[name[2]] + (name.includes('@') ? '@body' : '') : 'hCone'; } }
    // a player's character: his own file; until it is here the plain fighter stands in
    if (HERO.has(name.split('@')[0])) { const [nm, part] = name.split('@'), m = heroMesh(nm); if (this.sets[m]) { const em = u.em; u.em = heroEm(nm); const k = part ? m + (part === 'body' && u.mnt ? 'r@' : '@') + part : u.mnt ? m + 'r' : m; this.put(this.bucket(m, k, Math.min(2, lod + (lite.on ? 1 : 0))), u); if (lod < 3) this.put(this.bucket(m, k, 2, 1), u); u.em = em; return; } loadHero(this.sets, nm); name = part ? 'hero@' + part : 'hero'; }
    // a knight's horse is the same horse with a cloth over its chest
    if (name === 'warhorse') { this.put(this.bucket(set, 'trap', lod), u); name = 'horse'; }
    const body = set === 'horse' || name[1] === '_' || BODY.has(name.split('@')[0]); this.put(this.bucket(set, name, lod), u); if (lod < 3 && (body || lod < 1)) this.put(this.bucket(set, name, 2, 1), u);
  }
  put(o, u) {
    if (o.n >= this.max) return; const d = o.d, i = o.n++ * 20;
    d[i] = u.x; d[i + 1] = u.y; d[i + 2] = u.z; d[i + 3] = u.yaw; d[i + 4] = u.l0 + (u.gx || 0); d[i + 5] = u.l1 + (u.gz || 0); d[i + 6] = u.lk; d[i + 7] = u.pitch || 0; d[i + 8] = u.u0; d[i + 9] = u.u1; d[i + 10] = u.uk; d[i + 11] = u.scale || 1;
    d[i + 12] = u.c1[0]; d[i + 13] = u.c1[1]; d[i + 14] = u.c1[2]; d[i + 15] = (u.em || 0) + twistBits(u.tw || 0, u.tp || 0); d[i + 16] = u.c2[0]; d[i + 17] = u.c2[1]; d[i + 18] = u.c2[2]; d[i + 19] = u.hurt || 0;
  }
  end() { for (const k in this.b) { const o = this.b[k]; o.g.instanceCount = o.n; o.m.visible = o.n > 0; if (o.n) { o.ib.clearUpdateRanges(); o.ib.addUpdateRange(0, o.n * 20); o.ib.needsUpdate = true; } } }
  dispose() { for (const k in this.b) { this.scene.remove(this.b[k].m); this.b[k].g.dispose(); } this.b = {}; }
}
// where a point fixed to a bone of the trunk or arms is, for a figure as last drawn (o) or at another frame of its upper clip
export class Bones {
  constructor(set) { this.tx = set.meta.tx; this.w = this.tx * (set.meta.cols || 1); this.H = set.anim; this.t = [0, 0, 0]; this.q = [0, 0, 0]; }
  raw(row, b, p, o) { const H = this.H, f = THREE.DataUtils.fromHalfFloat; for (let k = 0; k < 3; k++) { const i = this.i(row, b * 3 + k); o[k] = f(H[i]) * p[0] + f(H[i + 1]) * p[1] + f(H[i + 2]) * p[2] + f(H[i + 3]); } return o; }
  i(row, x) { return ((row & 2047) * this.w + (row >> 11) * this.tx + x) * 4; }
  anc(row, k) { return THREE.DataUtils.fromHalfFloat(this.H[this.i(row, this.tx - 3) + k]); }
  at(o, b, p, out, f0 = o.u0, f1 = o.u1, fk = o.uk) { const A = this.raw(f0, b, p, this.t), B = this.raw(f1, b, p, this.q), v = [0, 0, 0], L = [0, 0, 0]; for (let k = 0; k < 3; k++) { L[k] = this.anc(o.l0, k) * (1 - o.lk) + this.anc(o.l1, k) * o.lk; v[k] = A[k] * (1 - fk) + B[k] * fk - (this.anc(f0, k) * (1 - fk) + this.anc(f1, k) * fk); }
    const cq = Math.cos(o.tp || 0), sq = Math.sin(o.tp || 0), ct = Math.cos(o.tw || 0), st = Math.sin(o.tw || 0); let x = v[0], y = cq * v[1] - sq * v[2], z = sq * v[1] + cq * v[2]; [x, z] = [ct * x + st * z, -st * x + ct * z]; x += L[0]; y += L[1]; z += L[2]; const s = o.scale || 1, P = o.pitch || 0, cp = Math.cos(P), sp = Math.sin(P); x *= s; y *= s; z *= s; [y, z] = [cp * y - sp * z, sp * y + cp * z]; const c = Math.cos(o.yaw), n = Math.sin(o.yaw); const X = c * x + n * z, Z = c * z - n * x, sl = g => (g > .5 ? g - 1 : g || 0) * 2; out[0] = o.x + X; out[1] = o.y + y + sl(o.gx) * X + sl(o.gz) * Z; out[2] = o.z + Z; return out; }
}
// frame pair for a clip at time t
export function clipAt(c, t, out, a = 'l') { let f = t / c.d * c.n; if (c.loop) f = ((f % c.n) + c.n) % c.n; else f = Math.min(c.n - 1.001, Math.max(0, f)); const i = Math.floor(f); out[a + '0'] = c.s + i; out[a + '1'] = c.s + Math.min(i + 1, c.n); out[a + 'k'] = f - i; return out; }
