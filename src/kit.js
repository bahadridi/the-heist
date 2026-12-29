import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { boxes, hits } from './shared.js';
import { surface } from './surface.js';

export const time = { value: 0 }, volume = { value: null }, toward = { value: null }, glow = { value: 1 };
// ink: a word projected from one point onto the hall. dark: library, gallery, mirror room.
export const ink = { map: { value: null }, eye: { value: new THREE.Vector3() }, axes: { value: new THREE.Matrix3() }, on: { value: 0 } }, dark = { value: new THREE.Vector3() };
export const DARK = 'float dk=vWP.x<-11.1?uDark.x:vWP.z>11.1?uDark.z:vWP.x>11.1?uDark.y:0.;', INKED = ['marble', 'parquet', 'green', 'wood', 'panel', 'carpet', 'stone', 'plain', 'brass'];
let seed = 5; export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
// ---- lamp light, baked once into a 3D texture so any number of lamps costs one lookup ----
const OFF = new Set((new URLSearchParams(location.search).get('off') || '').split(','));
const LO = [-26.8, -0.4, -11.8], CELL = 0.8, DIM = [100, 26, 45]; export const VOL = { lo: LO.map((v) => v.toFixed(4)), size: DIM.map((v) => (v * CELL).toFixed(4)) };
export function bakeLight(lamps) {
  const [nx, ny, nz] = DIM, sum = new Float32Array(nx * ny * nz * 3), stop = boxes.filter((b) => b.wall || b.roof || b.mat === 'gallery');
  for (const l of lamps) {
    const near = stop.filter((b) => b.x1 > l.p[0] - l.r && b.x0 < l.p[0] + l.r && b.y1 > l.p[1] - l.r && b.y0 < l.p[1] + l.r && b.z1 > l.p[2] - l.r && b.z0 < l.p[2] + l.r);
    const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((l.p[i] - l.r - LO[i]) / CELL))), b = [0, 1, 2].map((i) => Math.min(DIM[i] - 1, Math.ceil((l.p[i] + l.r - LO[i]) / CELL)));
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
      const q = [LO[0] + (x + 0.5) * CELL, LO[1] + (y + 0.5) * CELL, LO[2] + (z + 0.5) * CELL], d = Math.hypot(q[0] - l.p[0], q[1] - l.p[1], q[2] - l.p[2]);
      if (d >= l.r) continue;
      let k = (1 - d / l.r) ** 2 * l.i; if (near.some((s) => hits(s, l.p, q))) k *= 0.08;
      const i = (z * ny * nx + y * nx + x) * 3; for (let c = 0; c < 3; c++) sum[i + c] += k * l.c[c];
    }
  }
  // alpha: how much of each cell is empty, used as soft contact shadow
  const full = new Float32Array(nx * ny * nz), cut = (lo, hi, i) => Math.max(0, Math.min(hi, i + CELL) - Math.max(lo, i)) / CELL;
  for (const b of boxes) { if (b.rail) continue; const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], a = lo.map((v, i) => Math.max(0, Math.floor((v - LO[i]) / CELL))), c = hi.map((v, i) => Math.min(DIM[i] - 1, Math.floor((v - LO[i]) / CELL))); for (let z = a[2]; z <= c[2]; z++) for (let y = a[1]; y <= c[1]; y++) for (let x = a[0]; x <= c[0]; x++) full[z * ny * nx + y * nx + x] += cut(lo[0], hi[0], LO[0] + x * CELL) * cut(lo[1], hi[1], LO[1] + y * CELL) * cut(lo[2], hi[2], LO[2] + z * CELL); }
  const data = new Uint8Array(nx * ny * nz * 4); for (let i = 0; i < nx * ny * nz; i++) { for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, 255 * Math.sqrt(Math.min(1, sum[i * 3 + c] / 2.4))); data[i * 4 + 3] = 255 * (1 - Math.min(1, full[i])); }
  const t = new THREE.Data3DTexture(data, nx, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; volume.value = t;
  // which way the light comes from in each cell
  const lum = (x, y, z) => { const i = (Math.max(0, Math.min(nz - 1, z)) * ny * nx + Math.max(0, Math.min(ny - 1, y)) * nx + Math.max(0, Math.min(nx - 1, x))) * 3; return sum[i] * 0.4 + sum[i + 1] * 0.4 + sum[i + 2] * 0.2; }, dir = new Uint8Array(nx * ny * nz * 4);
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i += 4) { const k = 1 / (lum(x, y, z) + 0.02), g = [lum(x + 1, y, z) - lum(x - 1, y, z), lum(x, y + 1, z) - lum(x, y - 1, z), lum(x, y, z + 1) - lum(x, y, z - 1)]; for (let c = 0; c < 3; c++) dir[i + c] = Math.max(0, Math.min(255, 127.5 + 127.5 * g[c] * k * 0.5)); dir[i + 3] = 255; }
  const u = new THREE.Data3DTexture(dir, nx, ny, nz); u.minFilter = u.magFilter = THREE.LinearFilter; u.unpackAlignment = 1; u.needsUpdate = true; toward.value = u;
}
const f = (v) => v.toFixed(4);
export function lit(mat, move = '', bias = 0.55, inked = false, deep = 0) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: time, uVol: volume, uDir: toward, uMean: { value: mat.roughnessMap?.userData.mean || 0.6 }, uGlow: glow, uDark: dark, uInk: ink.map, uInkE: ink.eye, uInkM: ink.axes, uInkA: ink.on });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec3 vWP;varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nvWP=(modelMatrix*wq).xyz;vWN=normalize(mat3(modelMatrix)*wn);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform highp sampler3D uVol,uDir;uniform float uMean;uniform float uGlow,uInkA;uniform vec3 uDark,uInkE;uniform mat3 uInkM;uniform sampler2D uInk;varying vec3 vWP;varying vec3 vWN;
        vec4 vol(vec3 p){vec4 v=texture(uVol,(p-vec3(${LO.map(f)}))/vec3(${DIM.map((n) => f(n * CELL))}));v.rgb*=v.rgb*2.4;return v;}
        // reflections line up with the hall's real walls and floor
        vec3 inHall(vec3 d){d+=vec3(equal(d,vec3(0.)))*1e-4;d=mix(d,sign(d)*1e-4,vec3(lessThan(abs(d),vec3(1e-4))));if(max(abs(vWP.x),abs(vWP.z))>11.05)return d;vec3 a=(vec3(11.,19.5,11.)-vWP)/d,b=(vec3(-11.,0.,-11.)-vWP)/d,m=max(a,b);return vWP+d*max(min(m.x,min(m.y,m.z)),.01)-vec3(0.,5.2,0.);}`)
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = inHall(transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ));'))
      .replace('#include <map_fragment>', (deep ? `
        // displacement seen in the surface: shift the texture by its height along the view
        vec3 P1=dFdx(vWP),P2=dFdy(vWP),Pn=normalize(vWN),Pv=normalize(cameraPosition-vWP);vec2 U1=dFdx(vMapUv),U2=dFdy(vMapUv);vec3 Pa=cross(P2,Pn),Pb=cross(Pn,P1);float Pd=dot(P1,Pa);
        vec2 Ps=vec2(dot(Pv,Pa*U1.x+Pb*U2.x),dot(Pv,Pa*U1.y+Pb*U2.y))/(abs(Pd)<1e-9?1e-9:Pd)/max(abs(dot(Pv,Pn)),.35)*${f(deep)};vec2 pUv=vMapUv;for(int i=0;i<3;i++)pUv=vMapUv-Ps*(1.-texture2D(normalMap,pUv).a);
        #define vMapUv pUv
        #define vNormalMapUv pUv
        #define vRoughnessMapUv pUv
        #define vMetalnessMapUv pUv
        ` : '') + '#include <map_fragment>')
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_NORMALMAP
        diffuseColor.rgb*=.72+.42*texture2D(roughnessMap,vRoughnessMapUv*.25).g/uMean;
        #endif
        ${inked ? `if(uInkA>0.&&max(abs(vWP.x),abs(vWP.z))<11.3){vec3 q=(vWP-uInkE)*uInkM;if(q.z>1.){vec2 k=q.xy/(q.z*vec2(.5,.195));if(max(abs(k.x),abs(k.y))<1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.74,.52),textureLod(uInk,k*.5+.5,0.).a*uInkA);}}` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {vec3 p=vWP+normalize(vWN)*${f(bias)};vec4 v=vol(p);const vec3 w=vec3(.4,.4,.2);
        float o=smoothstep(.1,.85,v.a),base=dot(v.rgb,w);
        vec3 g=(texture(uDir,(p-vec3(${LO.map(f)}))/vec3(${DIM.map((n) => f(n * CELL))})).rgb-.5)*2.;
        vec3 nw=transformDirectionByInverseViewMatrix(normal,viewMatrix),L=normalize(g+nw*.25+vec3(1e-4,.02,1e-4));
        float nl=max(dot(nw,L),0.);${DARK}vec3 lamp=v.rgb*uGlow*(1.-.96*dk);
        reflectedLight.indirectDiffuse*=mix(.3,1.,o)*(1.-.72*dk);reflectedLight.indirectSpecular*=(1.-.9*dk)*mix(.15,1.,o)*clamp(.35+base*1.6,0.,1.4);
        reflectedLight.indirectDiffuse+=material.diffuseColor*lamp*(.3+1.05*nl);
        vec3 lv=normalize((viewMatrix*vec4(L,0.)).xyz);reflectedLight.directSpecular+=min(lamp*nl*BRDF_GGX(lv,geometryViewDir,normal,material)*2.,vec3(1.1));}`)
      .replace('#include <opaque_fragment>', 'if(!(dot(outgoingLight,vec3(1.))<1e3))outgoingLight=vec3(0.);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'lit' + move + bias + inked + deep; return mat;
}
function tex(size, draw, h = size) { const c = document.createElement('canvas'); c.width = size; c.height = h; draw(c.getContext('2d'), size, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export { tex };
// Tonal damask with a hidden eye in every medallion
const paper = (bg, ink, hi) => (x, n) => {
  x.fillStyle = bg; x.fillRect(0, 0, n, n);
  const leaf = (k) => { x.beginPath(); x.moveTo(0, -60 * k); x.bezierCurveTo(10 * k, -44 * k, 40 * k, -30 * k, 34 * k, 0); x.bezierCurveTo(40 * k, 30 * k, 10 * k, 44 * k, 0, 60 * k); x.bezierCurveTo(-10 * k, 44 * k, -40 * k, 30 * k, -34 * k, 0); x.bezierCurveTo(-40 * k, -30 * k, -10 * k, -44 * k, 0, -60 * k); };
  const motif = (cx, cy) => { x.save(); x.translate(cx, cy); x.fillStyle = ink; leaf(1); x.fill(); x.fillStyle = bg; leaf(0.8); x.fill(); x.fillStyle = ink; leaf(0.66); x.fill(); x.fillStyle = bg; x.beginPath(); x.moveTo(-15, 0); x.quadraticCurveTo(0, -13, 15, 0); x.quadraticCurveTo(0, 13, -15, 0); x.fill(); x.fillStyle = hi; x.beginPath(); x.arc(0, 0, 3.6, 0, 7); x.fill(); x.restore(); };
  for (const [a, b] of [[64, 64], [192, 192], [192, -64], [-64, 192], [64, 320], [320, 64]]) motif(a, b); };
const tiles = (x, n) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const d = (i + j) % 2; x.save(); x.beginPath(); x.rect(i * n / 2, j * n / 2, n / 2, n / 2); x.clip(); x.fillStyle = d ? '#1d2126' : '#9c9483'; x.fillRect(0, 0, n, n); for (let k = 0; k < 16; k++) { x.strokeStyle = d ? `rgba(190,190,180,${rnd(0.05, 0.3)})` : `rgba(80,72,62,${rnd(0.06, 0.3)})`; x.lineWidth = rnd(0.4, 2.4); x.beginPath(); let px = i * n / 2 + rnd(0, n / 2), py = j * n / 2 + rnd(0, n / 2); x.moveTo(px, py); for (let q = 0; q < 7; q++) { px += rnd(-34, 46); py += rnd(-34, 46); x.lineTo(px, py); } x.stroke(); } x.restore(); } x.fillStyle = '#3a342b'; for (const o of [0, n / 2]) { x.fillRect(o - 1.5, 0, 3, n); x.fillRect(0, o - 1.5, n, 3); } x.fillRect(n - 1.5, 0, 2, n); x.fillRect(0, n - 1.5, n, 2); };
const seams = (x, n) => { x.fillStyle = '#ccc'; x.fillRect(0, 0, n, n); x.fillStyle = '#555'; for (const o of [0, n / 2]) { x.fillRect(o - 1.5, 0, 3, n); x.fillRect(0, o - 1.5, n, 3); } };
const herring = (paint) => (x, n) => { x.fillStyle = '#20140c'; x.fillRect(0, 0, n, n); const w = n / 8, l = w * 4; for (let a = -12; a < 20; a++) for (let b = -3; b < 4; b++) for (const s of [0, 1]) { const px = (a + b * 8) * w, py = (s ? a : a - 7) * w; paint(x, px, py, s ? l : w, s ? w : l, s); } };
let ps = 7; const pr = () => (ps = (ps * 16807) % 2147483647) / 2147483647, tone = {};
const plank = (x, px, py, w, h, s) => { const k = ((((px / 64) % 8) + 8) % 8) + '_' + ((((py / 64) % 8) + 8) % 8) + s, v = (tone[k] ??= pr() * 34 - 18); x.fillStyle = `rgb(${96 + v},${64 + v * 0.8},${40 + v * 0.6})`; x.fillRect(px + 1, py + 1, w - 2, h - 2); for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? 'rgba(30,16,8,.22)' : 'rgba(170,120,80,.12)'; const o = ((v + 18) * 7 + i * 13) % (Math.min(w, h) - 6) + 3; s ? x.fillRect(px + 2, py + o, w - 4, 1.6) : x.fillRect(px + o, py + 2, 1.6, h - 4); } };
const frameOf = (c) => (x, n) => { x.fillStyle = c[0]; x.fillRect(0, 0, n, n); const g = (o, a, b) => { for (let i = 0; i < 8; i++) { x.fillStyle = `rgb(${[0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * i / 7)})`; x.fillRect(o + i, o + i + 4, n - 2 * (o + i), n - 2 * (o + i) - 8); } }; g(26, c[1], c[2]); g(50, c[2], c[3]); };
const rug = (x, n) => { x.fillStyle = '#5e1420'; x.fillRect(0, 0, n, n); x.fillStyle = '#8f7038'; x.fillRect(0, 10, n, 5); x.fillRect(0, n - 15, n, 5); x.fillStyle = '#2a1a20'; x.fillRect(0, 19, n, 12); x.fillRect(0, n - 31, n, 12); x.fillStyle = '#8f7038'; for (let i = 0; i < 16; i++) { x.fillRect(i * 16 + 5, 23, 6, 4); x.fillRect(i * 16 + 5, n - 27, 6, 4); } for (const o of [64, 192]) { x.save(); x.translate(o, n / 2); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = '#3c1018'; x.beginPath(); x.ellipse(0, -26, 9, 22, 0, 0, 7); x.fill(); x.fillStyle = '#8f7038'; x.beginPath(); x.ellipse(0, -24, 3, 12, 0, 0, 7); x.fill(); } x.rotate(Math.PI / 4); x.strokeStyle = '#8f7038'; x.lineWidth = 2.5; x.strokeRect(-15, -15, 30, 30); x.restore(); } };
const kinds = {
  plain: { rough: 0.75, noise: 0.1 }, stone: { rough: 0.62, noise: 0.22, dirt: 0.28, bump: 1.6 }, brass: { rough: 0.36, vary: 0.3, metal: 0.92, dirt: 0.22, wear: 0.8, noise: 0.08 }, velvet: { rough: 0.95, vary: 0.08, weave: 48, noise: 0.25, wear: 0 }, grain: { rough: 0.5, grain: 1, dirt: 0.4 },
  wool: { rough: 0.92, vary: 0.1, weave: 40, noise: 0.15, dirt: 0.25, wear: 0 }, leather: { rough: 0.42, noise: 0.35, bump: 1.2, dirt: 0.3 }, skin: { rough: 0.58, noise: 0.05, dirt: 0.12, wear: 0, bump: 0.8 },
  marble: { draw: tiles, relief: seams, size: 512, rough: 0.2, vary: 0.3, noise: 0.015, dirt: 0.32, wear: 0.7, bump: 1.6 },
  parquet: { draw: herring(plank), size: 512, rough: 0.42, vary: 0.35, emboss: 0.7, noise: 0.05, dirt: 0.5, wear: 0.7, bump: 1.8 },
  green: { draw: paper('#16302b', '#1c3b34', '#4c5a3c'), rough: 0.78, emboss: 1.1, noise: 0.08, dirt: 0.6 }, red: { draw: paper('#48131b', '#561922', '#7a4a30'), rough: 0.76, emboss: 1.1, noise: 0.08, dirt: 0.55 }, violet: { draw: paper('#241c36', '#2f2545', '#5c5078'), rough: 0.76, emboss: 1.1, noise: 0.08, dirt: 0.55 }, brown: { draw: paper('#2e221b', '#3a2c22', '#5f4a2e'), rough: 0.78, emboss: 1.1, noise: 0.08, dirt: 0.55 },
  wood: { draw: (x, n) => { x.fillStyle = '#5d3d26'; x.fillRect(0, 0, n, n); for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? 'rgba(28,15,8,.25)' : 'rgba(150,100,62,.14)'; x.fillRect(0, rnd(0, n), n, rnd(0.6, 4)); } x.fillStyle = '#1c110a'; for (const y of [0, n / 2]) x.fillRect(0, y, n, 2.5); }, rough: 0.55, emboss: 0.9, dirt: 0.5, wear: 0.6 },
  panel: { draw: frameOf(['#4b2e1c', [52, 31, 18], [70, 44, 27], [92, 59, 37]]), relief: frameOf(['#c0c0c0', [190, 190, 190], [70, 70, 70], [215, 215, 215]]), rough: 0.46, dirt: 0.5, wear: 0.5, bump: 2.4 },
  carpet: { draw: rug, rough: 0.96, vary: 0.06, weave: 64, emboss: 0.3, noise: 0.2, dirt: 0.5, wear: 0 },
};
export const mats = {}; export function toon(map = 'plain') { const coat = !OFF.has('coat') && { leather: 0.45, marble: 0.5 }[map]; return mats[map] ||= lit(coat ? new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: coat, clearcoatRoughness: 0.22, ...surface(kinds[map]) }) : new THREE.MeshStandardMaterial({ vertexColors: true, ...surface(kinds[map]) }), '', 0.55, !OFF.has('ink') && INKED.includes(map), OFF.has('deep') ? 0 : { marble: 0.018, panel: 0.05, parquet: 0.014 }[map] || 0); }
export const lacquer = (color, extra = {}) => lit(new THREE.MeshPhysicalMaterial({ color, clearcoat: 1, clearcoatRoughness: 0.07, ...extra }), '', 0.1);
export const solid = (color, extra = {}, move) => lit(new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra }), move, 0.1);
// plain parts take the material their colour stands for
const KIND = { '#d9a441': ['brass', '#b98d45'], '#a8792c': ['brass', '#9c7434'], '#8a6224': ['brass', '#80602c'], '#e8c06a': ['brass', '#c9a055'], '#cfc6b2': ['stone', '#b3aa98'], '#8f8571': ['stone', '#777061'], '#d5cdbb': ['stone', '#b5ad9c'], '#c5bcaa': ['stone', '#a79f8f'], '#74182a': ['velvet', '#561220'], '#8c2136': ['velvet', '#651827'], '#7d1a2a': ['velvet', '#561320'], '#1d2f4a': ['velvet', '#16202f'], '#1e4a44': ['velvet', '#16332e'], '#241a3a': ['velvet', '#1a1426'], '#6b3a20': ['grain', '#4d2a18'], '#4a2d1b': ['grain', '#38210f'], '#3a2413': ['grain', '#2c1a0e'], '#2a3340': ['grain', '#1c232c'] };
export const G = { box: (w, h, d) => new THREE.BoxGeometry(w, h, d), soft: (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, r), cyl: (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n, 1), ball: (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h), cone: (r, h, n = 18) => new THREE.ConeGeometry(r, h, n), torus: (r, t, n = 36) => new THREE.TorusGeometry(r, t, 8, n) };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler();
export function place(geo, { at = [0, 0, 0], rot = [0, 0, 0], size = [1, 1, 1], color = '#fff', uv = 2, fit } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m4.compose(new THREE.Vector3(...at), q4.setFromEuler(eu.set(...rot)), new THREE.Vector3(...size)));
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, c = new Float32Array(p.count * 3), C = new THREE.Color(color);
  for (let i = 0; i < p.count; i++) { C.toArray(c, i * 3); if (fit) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay >= ax && ay >= az) t.setXY(i, x / uv, z / uv); else if (ax > az) t.setXY(i, z / uv, y / uv); else t.setXY(i, x / uv, y / uv); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g;
}
export class Batch {
  constructor() { this.s = {}; }
  add(map, geo, o = {}) { const k = map === 'plain' && KIND[o.color]; if (k) { map = k[0]; o = { ...o, color: k[1], uv: o.uv || (map === 'stone' ? 1.6 : 0.9) }; } (this.s[map] ||= []).push(place(geo, o)); return this; }
  box(map, b, o = {}) { return this.add(map, G.box(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), { at: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2], ...o }); }
  build(parent, { cast = true, own } = {}) { for (const [k, l] of Object.entries(this.s)) { const g = mergeGeometries(l), m = new THREE.Mesh(g, own?.[k] || toon(k)); m.castShadow = cast; m.receiveShadow = true; parent.add(m); } return parent; }
}
