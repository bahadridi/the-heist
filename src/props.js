// Repeated props, drawn with GPU instancing: one draw per part, however many copies.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { place, toon, rnd, G } from './kit.js';
import * as W from './shared.js';
const O = new THREE.Object3D(), lathe = (p, n = 16) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n);
class Kit { // parts grouped by material, then stamped many times
  constructor() { this.parts = {}; }
  add(map, geo, o) { (this.parts[map] ||= []).push(place(geo, o)); return this; }
  stamp(scene, spots, cast = true) { for (const [map, list] of Object.entries(this.parts)) { const m = new THREE.InstancedMesh(mergeGeometries(list), toon(map), spots.length); spots.forEach(([x, y, z, ry = 0, s = 1, c], i) => { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (c) m.setColorAt(i, new THREE.Color(c)); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } }
}
export function buildProps(scene) {
  const steel = '#8b9099', dark = '#2b2e34';
  // suits of armour
  const a = new Kit(); a.add('stone', G.box(0.7, 0.16, 0.6), { at: [0, 0.08, 0], color: '#5d574c' });
  for (const s of [-1, 1]) a.add('brass', lathe([[0.055, 0], [0.07, 0.1], [0.06, 0.4], [0.085, 0.46], [0.075, 0.52], [0.1, 0.9]]), { at: [s * 0.13, 0.18, 0], color: steel }).add('brass', G.soft(0.13, 0.1, 0.32, 0.04), { at: [s * 0.13, 0.22, -0.08], color: steel }).add('brass', G.ball(0.13, 14, 10), { at: [s * 0.27, 1.55, 0], size: [1, 0.85, 1], color: steel }).add('brass', lathe([[0.05, -0.62], [0.065, -0.4], [0.06, -0.3], [0.075, 0]]), { at: [s * 0.32, 1.5, 0], rot: [-0.12, 0, s * 0.1], color: steel }).add('brass', G.ball(0.07, 10, 8), { at: [s * 0.37, 0.86, -0.06], color: dark });
  a.add('brass', lathe([[0.24, 0.92], [0.25, 1.0], [0.17, 1.14], [0.23, 1.36], [0.22, 1.54], [0.1, 1.64], [0, 1.65]], 20), { size: [1, 1, 0.74], color: steel }).add('brass', lathe([[0.09, 1.62], [0.13, 1.7], [0.14, 1.82], [0.11, 1.93], [0, 1.98]], 18), { size: [0.95, 1, 1.05], color: steel }).add('plain', G.box(0.17, 0.018, 0.05), { at: [0, 1.81, -0.125], color: '#050506' }).add('brass', G.soft(0.03, 0.22, 0.26, 0.01), { at: [0, 1.95, 0.02], color: '#6d1b22' }).add('grain', G.cyl(0.016, 0.02, 2.3, 8), { at: [0.42, 1.3, -0.12], color: '#4d2a18' }).add('brass', G.cone(0.05, 0.3, 6), { at: [0.42, 2.58, -0.12], color: steel });
  a.stamp(scene, W.PROPS.armour);
  // potted palms
  const p = new Kit(); p.add('brass', lathe([[0, 0], [0.17, 0], [0.13, 0.06], [0.25, 0.34], [0.27, 0.46], [0.24, 0.47], [0.22, 0.4], [0, 0.39]], 20), { color: '#8a6a3a' });
  for (let i = 0; i < 13; i++) { const g = new THREE.PlaneGeometry(0.17, 1.05, 2, 6), v = g.attributes.position, tilt = rnd(0.3, 0.75), ry = i * 2.4; for (let j = 0; j < v.count; j++) { const t = (v.getY(j) + 0.525) / 1.05, w = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), side = v.getX(j) * w, lean = t * t * tilt * 1.15; v.setXYZ(j, side, 0.4 + t * 1.15 * (1 - t * tilt * 0.45), lean + Math.abs(side) * 0.4); } g.computeVertexNormals(); const back = g.clone(); back.index.array.reverse(); back.computeVertexNormals(); for (const q of [g, back]) p.add('leather', q, { rot: [0, ry, 0], color: i % 3 ? '#24402a' : '#36512f' }); }
  p.stamp(scene, W.PROPS.palm);
  // leather armchairs
  const c = new Kit(), hide = '#4a2418'; c.add('leather', G.soft(0.86, 0.3, 0.8, 0.08), { at: [0, 0.32, 0], color: hide }).add('leather', G.soft(0.6, 0.16, 0.66, 0.07), { at: [0, 0.52, -0.05], color: '#5a2d1f' }).add('leather', G.soft(0.84, 0.86, 0.22, 0.1), { at: [0, 0.8, 0.34], rot: [0.16, 0, 0], color: hide }); for (const s of [-1, 1]) c.add('leather', G.soft(0.2, 0.42, 0.8, 0.09), { at: [s * 0.38, 0.58, 0], color: hide }).add('brass', G.cyl(0.03, 0.02, 0.18, 8), { at: [s * 0.34, 0.09, -0.32], color: '#8a6a3a' }).add('brass', G.cyl(0.03, 0.02, 0.18, 8), { at: [s * 0.34, 0.09, 0.32], color: '#8a6a3a' }); c.stamp(scene, W.PROPS.chair);
  // tall clocks
  const k = new Kit(); k.add('panel', G.box(0.56, 1.5, 0.36), { at: [0, 0.95, 0], uv: 0.8, color: '#b09078' }).add('grain', G.box(0.66, 0.2, 0.44), { at: [0, 0.1, 0], color: '#38210f' }).add('grain', G.box(0.64, 0.62, 0.42), { at: [0, 1.98, 0], color: '#4d2a18' }).add('grain', G.cone(0.42, 0.24, 4), { at: [0, 2.4, 0], rot: [0, Math.PI / 4, 0], color: '#38210f' }).add('plain', G.cyl(0.2, 0.2, 0.02, 28), { at: [0, 1.98, -0.215], rot: [Math.PI / 2, 0, 0], color: '#cfc5a8' }).add('brass', G.torus(0.21, 0.018, 28), { at: [0, 1.98, -0.22], color: '#b98d45' }).add('plain', G.box(0.012, 0.15, 0.01), { at: [0.02, 2.04, -0.232], rot: [0, 0, -0.3], color: '#111' }).add('plain', G.box(0.012, 0.1, 0.01), { at: [-0.04, 1.96, -0.232], rot: [0, 0, 1.3], color: '#111' }).add('brass', G.cyl(0.075, 0.075, 0.02, 18), { at: [0.06, 0.95, -0.19], rot: [Math.PI / 2, 0, 0], color: '#b98d45' }); k.stamp(scene, W.PROPS.clock);
  // brackets under every balcony and a cornice at the top of the hall
  const b = new Kit(); b.add('stone', G.box(0.2, 0.3, 0.34), { at: [0, -0.15, 0], color: '#8d8574' }).add('stone', G.box(0.26, 0.06, 0.4), { at: [0, 0.02, 0], color: '#a59c89' }); const br = [];
  for (let l = 1; l < 5; l++) for (let s = 0; s < 4; s++) for (let i = 0; i < 24; i++) { const [x, z] = W.turn(s, -10.6 + i * 0.922, -10.83); br.push([x, l < 4 ? W.LV[l] - 0.4 : W.ROOF - 0.25, z, -s * Math.PI / 2]); } b.stamp(scene, br, false);
  // loose papers and playing cards, piles of books
  const card = new Kit(); card.add('plain', G.box(0.09, 0.004, 0.13), { color: '#c9c0aa' }); const cards = []; for (let i = 0; i < 170; i++) { const [x0, x1, z0, z1, y] = [[-10, 10, -9, 10, 0.012], [-25, -12.5, -7, 7, 0.012], [12.5, 25, -3, 8, 0.012], [-6.5, 6.5, 12, 22, 0.012]][i % 4]; cards.push([rnd(x0, x1), y + rnd(0, 0.004), rnd(z0, z1), rnd(0, 6.3), rnd(0.9, i % 5 ? 1.2 : 2.2), ['#c9c0aa', '#b5a888', '#a88', '#ddd5c0'][i % 7 % 4]]); } card.stamp(scene, cards, false);
  const bk = new Kit(); let y = 0; for (let i = 0; i < 7; i++) { const h = rnd(0.035, 0.075), r = rnd(-0.5, 0.5); bk.add('leather', G.box(0.3, h, 0.22), { at: [rnd(-0.03, 0.03), y + h / 2, rnd(-0.03, 0.03)], rot: [0, r, 0], color: ['#5a1f22', '#223d36', '#6b5528', '#26304a', '#452c4a'][i % 5] }).add('plain', G.box(0.285, h * 0.7, 0.225), { at: [0.012, y + h / 2, 0], rot: [0, r, 0], color: '#b9ad8f' }); y += h; } bk.stamp(scene, W.PROPS.pile);
  // dust hanging in the moonlight
  const n = 420, at = new Float32Array(n * 3); for (let i = 0; i < n; i++) at.set(i % 3 ? [rnd(-7, 7), rnd(0.5, 19), rnd(-7, 7)] : [rnd(-25, 25), rnd(0.5, 4), rnd(-7, 8)], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); return g;
}
