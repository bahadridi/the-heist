import * as THREE from 'three';
import * as W from './shared.js';
import { time, glow, rnd, solid, lacquer, G, tex } from './kit.js';
import { buildHouse, buildPieces } from './house.js';
import { Thief } from './thief.js';
import { Arm, Replay } from './smooth.js';
import { Post, Quality } from './post.js';
import { buildTrials } from './trials.js';
import { clueCard, maskIcon } from './cards.js';
const { RULE } = W, $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = W.wrap;
const touch = matchMedia('(pointer:coarse)').matches, buzz = (p) => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(p); } catch {} };

const gl = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.5; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.08, 300); cam.rotation.order = 'YXZ'; scene.fog = new THREE.FogExp2('#0a0f1a', 0.014);
const hemi = new THREE.HemisphereLight('#7088b8', '#4a3a32', 0.75), moon = new THREE.DirectionalLight('#9dbcff', 2.6); scene.add(hemi, moon, moon.target);
moon.castShadow = true; moon.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); moon.shadow.radius = 3.5; moon.shadow.normalBias = 0.06; moon.shadow.bias = -0.0006; moon.position.set(6, 34, 5);
cam.layers.enable(4); const house = buildHouse(scene), trials = buildTrials(scene, house.portraits), sets = { chand: buildPieces(scene, 'chand'), shelf: buildPieces(scene, 'shelf') };
const post = new Post(gl, 2); let scale = touch ? 1.5 : 1.5;
function resize() { const r = Math.min(devicePixelRatio, scale); gl.setPixelRatio(r); gl.setSize(innerWidth, innerHeight, false); post.size(Math.round(innerWidth * r), Math.round(innerHeight * r)); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 76 : 60; cam.updateProjectionMatrix(); house.points.material.uniforms.px.value = innerHeight * r * 0.9; }
const pickScale = (v, i) => { scale = Math.min(devicePixelRatio, 1.5) * v; post.bloom = i < 4; post.haze = i < 3; resize(); }, quality = new Quality(pickScale, [1, 0.88, 0.76, 0.66, 0.56, 0.48]);
addEventListener('resize', resize); resize();

// Small things upstairs can't be seen from the mirror room, so they are skipped there and in its reflection.
const upstairs = []; { const box = new THREE.Box3(), at = new THREE.Vector3(), size = new THREE.Vector3(); scene.updateMatrixWorld(true); for (const s of Object.values(sets)) s.list.forEach((p) => p.g.traverse((o) => o.isMesh && upstairs.push(o))); scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || upstairs.includes(o)) return; box.setFromObject(o); box.getCenter(at); box.getSize(size); if (at.y > 7 && at.z < 11.6 && size.length() < 9 && o !== house.rope && o !== house.beam) upstairs.push(o); }); }
let away = false; function cull(on) { if (on === away) return; away = on; for (const o of upstairs) o.visible = !on; if (!on) gl.shadowMap.needsUpdate = true; }

// ---- masks ----
const tagTex = tex(256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#aeb6c8'; x.beginPath(); x.roundRect(20, 14, w - 40, h - 28, 18); x.fill(); x.fillStyle = '#10131f'; x.font = '800 52px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FAKE', w / 2, h / 2 + 3); }, 96);
// The mask's face as a height field: brow, sockets, nose, cheeks, lips and a narrow chin.
const bump = (x, y, a, b, u, v) => Math.exp(-(((x - a) / u) ** 2) - ((y - b) / v) ** 2), slim = (y) => 1 - 0.3 * clamp((-0.02 - y) / 0.24, 0, 1) ** 1.6;
const relief = (x, y) => { const q = x / slim(y), d = Math.max(0, 1 - (q / 0.19) ** 2 - (y / 0.25) ** 2), a = Math.abs(x); return 0.15 * Math.sqrt(d) + Math.min(1, d * 3) * (0.05 * bump(a, y, 0, -0.022, 0.02, 0.034) + 0.026 * bump(a, y, 0, 0.035, 0.015, 0.05) + 0.017 * bump(a, y, 0.07, 0.092, 0.055, 0.019) - 0.022 * bump(a, y, 0.073, 0.045, 0.04, 0.026) + 0.013 * bump(a, y, 0.1, -0.045, 0.036, 0.036) + 0.014 * bump(a, y, 0, -0.2, 0.034, 0.028)); };
const FACE = (() => { const g = new THREE.SphereGeometry(1, 48, 40, 0, Math.PI), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) * 0.25, x = p.getX(i) * 0.19 * slim(y); p.setXYZ(i, x, y, relief(x, y)); } g.computeVertexNormals(); return g; })();
const mouth = (y, bend) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => { const x = (i / 5 - 1) * 0.074, v = y + bend * (x / 0.074) ** 2; return new THREE.Vector3(x, v, relief(x, v) + 0.002); })), 20, 0.0125, 6);
const metals = [['#a3aebf', '#141a26'], ['#cf9a3c', '#5a3400']].map(([color, emissive]) => lacquer(color, { emissive, emissiveIntensity: 0.22, metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide })), hole = new THREE.MeshBasicMaterial({ color: '#0b0a12' }), tear = solid('#3f86c8', { emissive: '#2a66a8', emissiveIntensity: 0.6, roughness: 0.15 });
const masks = Array.from({ length: 6 }, () => {
  const g = new THREE.Group(), face = new THREE.Group(), parts = { shell: [], smile: [], cry: [], whole: [], cracked: [] }, add = (k, geo, m, p, s = [1, 1, 1], r = [0, 0, 0]) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.scale.set(...s); q.rotation.set(...r); face.add(q); parts[k].push(q); return q; };
  for (const s of [-1, 1]) { add('shell', G.ball(0.034, 14, 10), hole, [s * 0.073, 0.045, relief(s * 0.073, 0.045) - 0.004], [1.25, 0.55, 0.45], [0, s * 0.35, s * 0.28]); add(s < 0 ? 'shell' : 'whole', G.cone(0.05, 0.24, 10), metals[1], [s * 0.15, 0.28, 0], [1, 1, 0.7], [0, 0, -s * 0.4]); add('cry', G.ball(0.024, 10, 8), tear, [s * 0.085, -0.035, relief(s * 0.085, -0.035) + 0.004], [0.8, 1.9, 0.5]); }
  add('shell', FACE, metals[1], [0, 0, 0]); add('shell', G.cone(0.055, 0.32, 10), metals[1], [0, 0.34, 0], [1, 1, 0.7]); add('smile', mouth(-0.15, 0.052), hole, [0, 0, 0]); add('cry', mouth(-0.108, -0.052), hole, [0, 0, 0]); add('cracked', G.cone(0.05, 0.07, 5), metals[1], [0.115, 0.215, 0], [1, 1, 0.7], [0, 0, -0.9]);
  let from = null; for (const [x, y] of [[0.115, 0.17], [0.07, 0.105], [0.112, 0.03], [0.04, -0.045], [0.07, -0.09], [0.018, -0.18]]) { const to = V(x, y, relief(x, y) + 0.003); if (from) { const q = add('cracked', G.cyl(0.011, 0.008, from.distanceTo(to) + 0.012, 5), hole, from.clone().add(to).multiplyScalar(0.5).toArray()); q.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize()); } from = to; }
  face.scale.setScalar(1.35); g.add(face); const stand = new THREE.Group(); for (const [geo, c, y] of [[G.cyl(0.3, 0.36, 0.95), '#3a2a48', 0.48], [G.cyl(0.38, 0.38, 0.07), '#d9a441', 0.98], [G.cyl(0.42, 0.46, 0.1), '#d9a441', 0.05]]) { const m = new THREE.Mesh(geo, solid(c)); m.position.y = y; m.castShadow = true; stand.add(m); } scene.add(stand);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, map: tagTex, color: '#b8b8b8' })); tag.scale.set(0.62, 0.23, 1); tag.visible = false; scene.add(tag); scene.add(g);
  const dress = ([metal, mouth, crack]) => { for (const k in parts) for (const q of parts[k]) { if (q.material === metals[0] || q.material === metals[1]) q.material = metals[metal]; q.visible = k === 'shell' || (k === 'smile' ? mouth === 1 : k === 'cry' ? mouth === 0 : k === 'whole' ? !crack : !!crack); } };
  return { g, face, stand, tag, dress, look: '' };
});

// ---- small effects ----
const FX = 120, fx = Array.from({ length: FX }, () => ({ life: 0, p: V(), v: V() })), dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), FX); dust.frustumCulled = false; scene.add(dust); fx.forEach((_, i) => dust.setColorAt(i, new THREE.Color('#fff')));
let fi = 0; const O = new THREE.Object3D(), C = new THREE.Color(), rr = (a) => (Math.random() * 2 - 1) * a;
function puff(p, n, { v = 1.6, up = 0.8, s = 0.07, life = 0.6, g = 0, c = '#8d8798' } = {}) { for (let i = 0; i < n; i++) { const f = fx[fi]; dust.setColorAt(fi, C.set(Array.isArray(c) ? c[i % c.length] : c)); fi = (fi + 1) % FX; f.p.set(p.x + rr(0.2), p.y + rr(0.1), p.z + rr(0.2)); f.v.set(rr(v), up * (0.3 + Math.random()), rr(v)); f.max = f.life = life * (0.7 + Math.random() * 0.6); f.s = s * (0.6 + Math.random()); f.g = g; } dust.instanceColor.needsUpdate = true; }
const rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; scene.add(m); return { m, k: 1 }; }); let ri = 0;
function ring(p, to, dur, c = '#ffcf5c') { const q = rings[ri++ % 5]; Object.assign(q, { k: 0, to, dur }); q.m.position.copy(p); q.m.material.color.set(c); q.m.visible = true; }
let shake = 0, flash = 0;

// ---- state ----
let ws, my = null, S = null, at = 0, newsSeen = 0, jumpId = null, actKey = '', solids = W.solids([]), near = [], lookIdle = 9, yaw = Math.PI, pitch = 0.12, target = { near: 0 }, seenActs = new Map();
const me = { pos: V(), vel: V(), face: Math.PI, ground: true, coyote: 0, buffer: 0, air: 0, top: 0, step: 0 }, others = new Map(), input = { x: 0, z: 0 }, keys = new Set();
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, mine = () => S?.players.find((p) => p.id === my), carried = (id) => S?.masks.find((m) => m.by === id), age = (a) => a.age + (performance.now() - at) / 1000;
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem('heist-' + k) : sessionStorage.setItem('heist-' + k, v); } catch { return null; } };
function connect(join) {
  let ok = false; ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`); ws.onopen = () => ws.send(JSON.stringify({ t: 'join', ...join }));
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'error') { $('error').textContent = m.text; store('token', ''); ws.onclose = null; ws.close(); return; } if (m.t === 'you') { ok = true; my = m.id; store('token', m.token); store('room', m.code); history.replaceState(0, '', '?room=' + m.code); } if (m.t === 's') { S = m; at = performance.now(); replay.add(m, at); news(); } if (m.t === 'push') { me.vel.x = m.f[0] * 9; me.vel.z = m.f[1] * 9; me.vel.y = 3.4; me.ground = false; shake = 0.35; buzz(80); const t = others.get(my); if (t) t.hit(-4); } };
  ws.onclose = () => { if (!ok) $('error').textContent = 'Could not connect. Trying again...'; setTimeout(() => connect(ok ? { code: store('room'), token: store('token') } : join), 1200); };
}
function shout(a, b, color = '', ms = 3200, small = false) { $('shout').hidden = false; $('shout').classList.toggle('small', small); $('shouttext').textContent = a; $('shouttext').style.color = color; $('shoutsub').textContent = b; clearTimeout(news.t); news.t = setTimeout(() => { $('shout').hidden = true; }, ms); buzz([40, 40, 80]); }
function news() { for (const n of S.news) if (n.id > newsSeen) { newsSeen = n.id; const p = document.createElement('p'); p.textContent = n.text; const who = S.players.find((q) => q.id === n.who); if (n.big) shout(n.text, n.big, who?.color); if (who) p.style.color = who.color; $('news').append(p); while ($('news').children.length > 4) $('news').firstChild.remove(); setTimeout(() => p.remove(), 5000); } }

// ---- movement ----
const R = 0.32, JUMP = 6.7, GRAV = 20;
const over = (b, x, z, r) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) < r;
function floorAt(x, y, z) { let f = -9; for (const b of near) if (!b.oneway && b.y1 <= y && b.y1 > f && over(b, x, z, 0.14)) f = b.y1; return f; }
function pushOut(p) { for (const b of near) { if (p.y + 1.6 < b.y0 || p.y + (me.ground ? 0.6 : 0.3) >= b.y1 || !over(b, p.x, p.z, R)) continue; if (b.oneway && p.x > b.x0) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1); let nx = p.x - cx, nz = p.z - cz, l = Math.hypot(nx, nz), d; if (l > 1e-5) { nx /= l; nz /= l; d = R - l; } else { const o = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; nx = o[1]; nz = o[2]; d = o[0] + R; } p.x += nx * d; p.z += nz * d; const v = me.vel.x * nx + me.vel.z * nz; if (v < 0) { me.vel.x -= nx * v; me.vel.z -= nz * v; } } }
function move(dt, ix, iz, speed, stunned) {
  const s = Math.sin(yaw), c = Math.cos(yaw), wx = (ix * c + iz * s) * speed, wz = (-ix * s + iz * c) * speed, a = (stunned ? 5 : me.ground ? 46 : 16) * dt, dx = wx - me.vel.x, dz = wz - me.vel.z, d = Math.hypot(dx, dz); if (d) { const k = Math.min(1, a / d); me.vel.x += dx * k; me.vel.z += dz * k; }
  if (Math.hypot(ix, iz) > 0.1) me.face = Math.atan2(-wx, -wz); me.coyote -= dt; me.buffer -= dt;
  if (me.buffer > 0 && me.coyote > 0 && !stunned) { me.vel.y = JUMP; me.buffer = me.coyote = 0; me.ground = false; others.get(my)?.hit(2.4); puff(me.pos, 4); }
  me.vel.y = Math.max(-24, me.vel.y - GRAV * dt); me.pos.x += me.vel.x * dt; me.pos.z += me.vel.z * dt; pushOut(me.pos);
  if (me.vel.y > 0 && near.some((b) => !b.oneway && b.y0 > me.pos.y + 1.2 && b.y0 < me.pos.y + 1.75 && over(b, me.pos.x, me.pos.z, 0.1))) me.vel.y = 0;
  const was = me.pos.y, f = floorAt(me.pos.x, was + (me.ground ? 0.6 : 0.3), me.pos.z); me.pos.y += me.vel.y * dt; me.top = me.ground ? me.pos.y : Math.max(me.top, me.pos.y);
  if (me.vel.y <= 0 && (me.pos.y <= f || (me.ground && me.pos.y - f < 0.42))) { if (!me.ground) { const h = me.top - f; others.get(my)?.hit(-Math.min(4, 0.5 + h)); puff(V(me.pos.x, f, me.pos.z), h > 5 ? 16 : 5, { v: h > 5 ? 3.5 : 1.6 }); if (h > 5) { send({ t: 'splat' }); shake = 0.6; buzz(120); } } me.pos.y = f; me.vel.y = 0; me.ground = true; me.coyote = 0.1; } else me.ground = false;
  const sp = Math.hypot(me.vel.x, me.vel.z); if (me.ground && sp > 5 && (me.step -= dt) < 0) { me.step = 0.3; puff(me.pos, 1, { v: 0.4, up: 0.4, s: 0.05 }); }
}

// ---- what the Eye changed ----
function readActs() {
  const list = S.acts.map((a) => ({ ...a, age: age(a) })), key = list.map((a) => a.kind + a.id + (a.kind === 'erase' ? a.age > RULE.warn : a.kind === 'pieces' ? a.age > RULE.fly : a.kind === 'door' ? a.age > 0.45 : 1)).join(); if (key !== actKey) { actKey = key; solids = W.solids(list); }
  const now = new Set(list.map((a) => a.kind + a.id + a.by));
  for (const a of list) { const k = a.kind + a.id + a.by; if (seenActs.has(k)) continue; seenActs.set(k, a); const who = S.players.find((p) => p.id === a.by), p = who && others.get(who.id); if (p && a.age < 0.6 && !['door', 'dark'].includes(a.kind)) { ring(p.pos.clone().add(V(0, 1, 0)), 16, 0.9, who.color); puff(p.pos.clone().add(V(0, 1.4, 0)), 12, { v: 3, up: 2, c: [who.color, '#ffe3a0'], s: 0.05 }); } if (['door', 'dark'].includes(a.kind)) continue; if (a.kind === 'pieces') shake = Math.max(shake, 0.18); }
  for (const k of seenActs.keys()) if (!now.has(k)) seenActs.delete(k);
  return list;
}
const q0 = new THREE.Quaternion(), qa = new THREE.Quaternion(), ez = V(0, 0, 1);
function movePieces(dt, t, list, eyeAt) {
  for (const [name, set] of Object.entries(sets)) {
    const a = list.find((x) => x.kind === 'pieces' && W.EYES.find((e) => e.id === x.id).set === name), eyes = W.EYES.filter((e) => e.set === name).map((e) => ({ e, s: e.spots[S.plan.spot[e.id]] })), d = (o) => Math.hypot(eyeAt.x - o.s.eye[0], eyeAt.y - o.s.eye[1], eyeAt.z - o.s.eye[2]), best = eyes.sort((x, y) => d(x) - d(y))[0], calm = clamp(1 - (d(best) - 1.1) / 5, 0, 1);
    const hot = a ? Math.max(0, 0.9 - a.age) : target.kind === 'pieces' && target.near >= 1 && best.e.id === target.id ? 0.3 + 0.12 * Math.sin(t * 9) : 0; for (const m of Object.values(set.mat)) m.emissiveIntensity = hot;
    set.list.forEach((p, i) => {
      const home = a && W.EYES.find((e) => e.id === a.id).homes[i], L = best.s.loose[i];
      if (home) { const k = clamp((a.age - i * 0.02) / (RULE.fly - 0.2), 0, 1), x = k - 1, e = 1 + 2.7 * x * x * x + 1.7 * x * x; if (!p.go) { p.go = { p: p.p.clone(), s: p.s, q: p.g.quaternion.clone() }; } p.p.set(...home.p); const bad = a.dur - a.age < 1.6 ? 1 - (a.dur - a.age) / 1.6 : 0; p.g.position.lerpVectors(p.go.p, p.p, e); p.g.position.y += Math.sin(t * 50 + i) * 0.05 * bad; p.g.position.z += Math.sin(t * 43 + i * 2) * 0.05 * bad; p.s = p.go.s + (1 - p.go.s) * k; p.g.quaternion.copy(p.go.q).slerp(qa.setFromAxisAngle(ez, home.r), k); if (k === 1 && !p.hit) { p.hit = 1; puff(p.p, 2, { c: '#e8c98a' }); } }
      else { p.go = null; p.hit = 0; const w = 1 - calm, k = 1 - Math.exp(-(p.p.y < -20 ? 99 : 3.2) * dt); p.p.lerp(V(...L.p), k); p.s += (L.s - p.s) * k; p.g.position.copy(p.p); p.g.position.y += Math.sin(t * 0.9 + p.ph) * 0.22 * w; qa.setFromAxisAngle(ez, L.r); q0.setFromEuler(new THREE.Euler(p.tilt[0] * w, p.tilt[1] * w, p.tilt[2] * w)); p.g.quaternion.slerp(qa.multiply(q0), k); }
      p.g.scale.setScalar(p.s);
    });
  }
}
function showHouse(dt, t, list) {
  for (const tr of W.traps) { const g = house.groups[tr.id], a = list.find((x) => x.kind === 'erase' && x.id === tr.id), hint = target.kind === 'erase' && target.near >= 1 && target.id === tr.id; g.visible = a ? a.age < RULE.warn ? Math.sin(a.age * 46) > -0.25 : a.dur - a.age < 0.5 && Math.sin(a.age * 40) > 0 : hint ? Math.sin(t * 16) > -0.7 : true; if (a && a.age > RULE.warn && !g.userData.gone) { g.userData.gone = 1; puff(V(...tr.at), 16, { v: 2.4, up: -1, c: ['#d9a441', '#6b3a20'], s: 0.1, life: 1 }); } if (!a) g.userData.gone = 0; }
  house.paintings.forEach((p, k) => { p.u.eye.value.set(...W.paintEye(S.plan, k)); const a = list.find((x) => x.kind === 'paint' && x.id === k); p.u.melt.value = damp(p.u.melt.value, a?.real ? 1.1 : 0, a ? 3.5 : 6, dt); p.u.wob.value = damp(p.u.wob.value, a && !a.real ? 1 : 0, 9, dt); p.m.visible = p.u.melt.value < 1.02; });
  const d = list.find((x) => x.kind === 'mirror'); house.mdoors.forEach((g, k) => { const s = k !== S.plan.door ? 5 : d ? 'both' : 3; if (g.userData.s !== s) { g.userData.s = s; house.showDoor(g, s); } });
  house.statues.forEach((g) => { let b = null, m = 12; for (const o of others.values()) { const q = Math.hypot(o.pos.x - g.position.x, o.pos.z - g.position.z); if (o.pos.y < 3 && q < m) { m = q; b = o; } } const y = b ? Math.atan2(g.position.x - b.pos.x, g.position.z - b.pos.z) : Math.atan2(g.position.x, g.position.z); g.rotation.y += wrap(y - g.rotation.y) * (1 - Math.exp(-2.2 * dt)); });
  const day = S.phase === 'play' ? clamp((75 - S.left) / 75, 0, 1) : S.phase === 'over' && !S.winner ? 1 : 0; house.dawn.value = damp(house.dawn.value, day, 1.5, dt); const w = house.dawn.value; moon.color.set('#9dbcff').lerp(C.set('#ff9a5a'), w); moon.intensity = 2.6 + w * 1.6; hemi.color.set('#7088b8').lerp(C.set('#ffc19a'), w); hemi.intensity = 0.75 + w * 0.8; house.pane.color.set('#4d5a78').lerp(C.set('#ffb070'), w); glow.value = 1 - w * 0.25; house.beam.material.opacity = 0.028 + 0.008 * Math.sin(t * 2);
}
function showMasks(t, p) {
  S.masks.forEach((m, i) => {
    const k = masks[i], own = m.by && others.get(m.by), y = m.stand ? 1.42 : 0.75; if (k.look !== m.look.join('')) { k.look = m.look.join(''); k.dress(m.look); }
    k.stand.visible = m.stand && !m.by; k.stand.position.set(...m.p);
    if (own) { if (k.on !== m.by) { own.hold.add(k.g); k.g.position.set(0, 0, 0); k.g.rotation.set(0, 0, 0); k.on = m.by; } } else { if (k.on !== 'world') { scene.add(k.g); k.on = 'world'; } k.g.position.set(m.p[0], m.p[1] + y + Math.sin(t * 1.6 + i) * 0.03, m.p[2]); k.g.rotation.set(0, m.ang, 0); }
    k.tag.visible = !!p.fakes?.[m.id] && Math.hypot(cam.position.x - m.p[0], cam.position.z - m.p[2]) < 12; if (k.tag.visible) { const w = V(); k.g.getWorldPosition(w); k.tag.position.set(w.x, w.y + (own ? 1.25 : 0.85), w.z); }
  });
}
// Hold a clue in view for a moment and it is yours.
const held = {}; let view = {};
function spy(dt, p, c, f) {
  view = {}; const off = Object.fromEntries(S.acts.filter((a) => a.kind === 'dark').map((a) => [a.id, true]));
  for (const id of ['ink', 'mirror', 'shadow']) { const v = view[id] = p.hide === null && !(p.stun > 0) ? W.clueView(S.plan, S.lamp, off, id, c, f) : 0, h = held[id] ||= { t: 0, away: 9 }; if (v < 1) { h.away += dt; h.t = 0; continue; } h.t += dt; if (h.t > 0.95 && h.away > 1.5) { h.away = 0; send({ t: 'spy', id, cam: c, f }); } }
}

// ---- screen text ----
let chipKey = '', shownSheet = ''; const chip = (p, tag, extra) => { const e = document.createElement(tag); e.className = 'chip' + (p.on ? '' : ' off'); e.style.setProperty('--c', p.color); { const n = document.createElement('span'); n.textContent = p.name + (p.id === my ? ' (you)' : ''); e.append(n); } if (extra !== undefined) { const b = document.createElement('b'); b.textContent = ' ' + extra; e.append(b); } return e; };
async function screens(p) {
  const s = S.phase === 'lobby' ? 'lobby' : S.phase === 'final' ? 'final' : 'play'; if (s !== shownSheet) { shownSheet = s; for (const id of ['join', 'lobby', 'final']) $(id).hidden = id !== s; $('hud').hidden = s !== 'play'; $('hud').classList.toggle('done', false); if (s === 'lobby') { $('rc').textContent = S.code; const q = await (await fetch('/qr?room=' + S.code)).json(); $('qr').innerHTML = q.svg; $('link').textContent = q.link; } if (s !== 'play') document.exitPointerLock?.(); }
  const host = S.host === my, key = S.phase + S.host + S.players.map((o) => [o.id, o.on, o.points]); if (key !== chipKey) { chipKey = key; $('who').classList.toggle('many', S.players.length > 4); $('who').replaceChildren(...S.players.map((o) => chip(o, 'div', o.points))); $('board').replaceChildren(...S.players.map((o) => chip(o, 'li', o.bot ? 'rival' : ''))); $('bots').hidden = $('start').hidden = !host; $('wait').hidden = host; $('again').hidden = !host; const rank = [...S.players].sort((a, b) => b.points - a.points); $('score').replaceChildren(...rank.map((o) => chip(o, 'li', o.points))); $('champ').textContent = rank[0] ? (rank[1]?.points === rank[0].points ? 'A tie between thieves' : rank[0].name + ' is the master thief') : ''; }
  $('over').hidden = S.phase !== 'over'; $('hud').classList.toggle('done', S.phase === 'over'); if (S.phase === 'over') { const w = S.players.find((o) => o.id === S.winner); $('overtext').textContent = w ? (w.id === my ? 'You got out with it' : w.name + ' got out with it') : 'Sunrise. Nobody got out.'; $('oversub').textContent = S.night < 2 ? `Night ${S.night + 2} of 3 starts in ${Math.ceil(S.next)}${S.night === 1 ? '. The real mask is worth 5' : ''}` : 'That was the last night'; $('skip').hidden = !host; report(); $('book').hidden = true; closeCard(); }
  if (S.phase !== 'play') return; const left = Math.max(0, S.left - (performance.now() - at) / 1000); $('clock').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; $('clock').classList.toggle('late', left < 60);
}
let hintText = null; const hint = (t) => { if (t === hintText) return; hintText = t; $('hint').style.opacity = t ? 1 : 0; if (t) $('hint').textContent = t; };
function buttons(p, m) {
  act = trials.nearest(S, my, me, p, W.fwd(yaw, pitch), !!m); const tip = trials.hint(S, my, me, p, act), since = (performance.now() - at) / 1000, q = me.pos.toArray();
  const left = Math.max(0, p.cool - since), ready = !m && !left && target.near >= 1, e = $('eye'); e.classList.toggle('ready', ready); e.classList.toggle('wait', !!m || left > 0); $('verb').textContent = m ? 'Hands full' : left ? Math.ceil(left) : ready ? target.say : touch ? 'Eye' : 'Eye E'; $('fill').setAttribute('stroke-dasharray', `${((left ? 1 - left / p.coolMax : m ? 0 : target.near) * 100).toFixed(0)} 200`); $('shove').classList.toggle('wait', p.shove > 0);
  $('hand').hidden = !act; if (act) $('hand').textContent = act.say + (touch ? '' : ' Q');
  const door = W.DOORS.find((d) => Math.hypot(d.at[0] - q[0], q[1], d.at[2] - q[2]) < 2.6), room = W.roomAt(q), wait = Math.max(0, p.trick - since); $('trick').hidden = p.hide !== null || (!door && room === 'hall') || S.acts.some((a) => (door ? a.kind === 'door' && a.id === door.id : a.kind === 'dark' && a.id === room)); $('trick').classList.toggle('wait', wait > 0); $('trick').textContent = wait > 0 ? Math.ceil(wait) : (door ? 'Lock door' : 'Lights out') + (touch ? '' : ' C');
  const k = touch ? '' : ' (E)', n = W.CLUES.filter((id) => p.notes?.[id]).length;
  hint(p.climb ? 'Climbing out...' : p.stun > 0 ? 'Knocked down' : p.hide !== null || S.key?.by === my ? tip : m ? !S.open ? 'The rope isn\'t down yet. Hide it or guard it' : me.pos.y > 13 ? 'Get to the rope. Drop the mask if you need your Eye' : 'If you trust your clues, take it up to the rope' : view.ink === 1 || view.mirror === 1 || view.shadow === 1 ? null : tip ? tip : ready ? { pieces: `It lines up. Use the Eye${k}`, paint: `Is it a real door? Use the Eye${k}`, mirror: `A door only the mirror sees. Use the Eye${k}`, erase: `The pillar hides that floor. Erase it${k}` }[target.kind] : view.ink > 0.45 ? 'The paint is almost a word' : target.near > 0.6 ? 'Something is lining up here...' : S.night === 0 && S.left > 335 ? S.left > 348 ? 'Six masks. Only one is real' : 'Find clues. Look for brass plates' : S.open ? 'Take the mask you believe in and climb the rope' : n >= 3 ? 'Work out which mask is real. Doubt your clues' : n ? 'Find another clue. Check this one for a lie' : 'Find a clue. Brass plates tell you how');
  $('rope').textContent = S.open ? 'Rope is down' : `Rope in ${Math.floor(Math.max(0, S.ropeIn - since) / 60)}:${String(Math.floor(Math.max(0, S.ropeIn - since) % 60)).padStart(2, '0')}`; $('rope').classList.toggle('on', S.open); $('count').textContent = `${n}/6`;
}

// ---- clue cards and the notebook ----
let noteN = 0, open = null, marks = {}, nightId = ''; const pocket = $('pocket');
function notes(p) {
  const id = S.code + S.night; if (id !== nightId) { nightId = id; shout('Find the real mask', S.night ? `Night ${S.night + 1}. Trust nobody` : 'Your friends will lie, twist clues and sabotage you', '#ffd98a', 5000); noteN = 0; marks = {}; closeCard(); $('book').hidden = true; }
  const fresh = Object.entries(p.notes || {}).find(([, q]) => q.n > noteN); if (fresh) { noteN = Math.max(...Object.values(p.notes).map((q) => q.n)); openCard(fresh[0], fresh[1], true); buzz([30, 40, 60]); if (!$('book').hidden) drawBook(p); }
  if (open?.fresh) { const far = Math.hypot(...open.at.map((v, i) => v - me.pos.toArray()[i])) > 8.5; if (far || p.twists < 1) $('twist').hidden = $('twistinfo').hidden = true; if (far && open.auto) closeCard(); }
}
function openCard(id, q, fresh) { const p = mine(); open = { id: id.replace('+', ''), fresh, auto: fresh, at: me.pos.toArray() }; pocket.replaceChildren(clueCard(id, q)); $('cardname').textContent = W.CLUENAME[open.id]; $('twist').hidden = $('twistinfo').hidden = !fresh || p.twists < 1; document.body.classList.add('reading'); $('twist').textContent = `Twist it (${p.twists} left)`; $('card').classList.toggle('big', !fresh); $('card').hidden = false; }
function closeCard() { open = null; document.body.classList.remove('reading'); $('card').hidden = true; }
function drawBook(p) {
  const list = Object.entries(p.notes).sort((a, b) => a[1].n - b[1].n), says = ([id, q]) => ({ trait: q.trait, value: marks[id] === 'lie' ? 1 - q.value : q.value });
  $('pages').replaceChildren(...list.map(([id, q]) => { const e = document.createElement('div'), b = document.createElement('button'), row = document.createElement('div'); e.className = 'page ' + (marks[id] || ''); b.className = 'look'; b.append(clueCard(id.replace('+', ''), q)); b.setAttribute('aria-label', 'Look closer'); b.onclick = () => openCard(id, q, false); row.className = 'marks'; for (const k of ['true', 'lie']) { const t = document.createElement('button'); t.className = 'mark ' + k; t.textContent = k === 'true' ? 'True' : 'Lie'; t.setAttribute('aria-pressed', marks[id] === k); t.onclick = () => { marks[id] = marks[id] === k ? undefined : k; drawBook(mine()); }; row.append(t); } e.append(b, row); return e; }));
  const facts = list.map(says), clash = [0, 1, 2].filter((t) => new Set(facts.filter((q) => q.trait === t).map((q) => q.value)).size > 1);
  $('empty').hidden = !!list.length; $('check').hidden = $('could').hidden = !list.length; $('clash').textContent = clash.length ? `Your clues disagree about ${clash.map((t) => W.TRAITS[t].join(' or ')).join(' and ')}. One is a lie.` : '';
  $('suspects').replaceChildren(...S.masks.map((m) => { const e = document.createElement('div'), out = p.fakes[m.id] || facts.some((q) => !clash.includes(q.trait) && m.look[q.trait] !== q.value); e.className = 'suspect' + (out ? ' out' : ''); e.append(maskIcon(m.look, 60)); return e; }));
}
const book = () => { const p = mine(); if (!p || S.phase !== 'play') return; const b = $('book'); b.hidden = !b.hidden; if (!b.hidden) { closeCard(); drawBook(p); document.exitPointerLock?.(); } };
$('notes').onclick = $('shut').onclick = book; $('away').onclick = closeCard; $('twist').onclick = () => { if (open) { send({ t: 'twist', id: open.id }); shout('Twisted', 'The next reader sees the opposite. Nobody was told', '#ffd98a', 2600, true); closeCard(); } };
$('skip').onclick = () => send({ t: 'next' });
let reportId = '';
function report() {
  const id = S.code + S.night; if (reportId === id || !S.report) return; reportId = id; const R = S.report, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  $('truth').replaceChildren(maskIcon(R.look, 84), el('p', '', `The real mask was ${R.look.map((v, i) => W.TRAITS[i][v]).join(', ')}`)); $('lies').replaceChildren(...R.believed.map((t) => el('p', '', t)));
  $('tally').replaceChildren(...[...S.players].sort((a, b) => b.points - a.points).map((o) => chip(o, 'div', o.points)));
  $('trail').replaceChildren(...R.clues.map((c) => { const e = el('li', c.twists.length ? 'bent' : ''); e.append(el('b', '', W.CLUENAME[c.id]), el('span', '', `Truth: ${W.TRAITS[c.trait][c.truth]}`), el('span', '', c.found.length ? 'Read by ' + c.found.join(', ') : 'Nobody found it')); if (c.twists.length) e.append(el('em', '', c.twists.join(', then ') + (c.value === c.truth ? ' changed it, and it ended up true' : ` changed it to ${W.TRAITS[c.trait][c.value]}`))); return e; }));
}

// ---- input ----
let stick = null, look = null, act = null, outAt = 0; const nub = $('stick').firstElementChild, turnCam = (dx, dy, s) => { yaw = wrap(yaw - dx * s); pitch = clamp(pitch + dy * s * 0.8, -0.75, 1.1); lookIdle = 0; };
$('c').addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.pointerType === 'mouse') { if (S && S.phase === 'play') { if (document.pointerLockElement) { doShove(); return; } if ($('book').hidden && $('card').hidden) try { $('c').requestPointerLock()?.catch?.(() => {}); } catch {} } look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } if (e.clientX < innerWidth * 0.45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; Object.assign($('stick').style, { left: e.clientX + 'px', top: e.clientY + 'px' }); } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (document.pointerLockElement) return turnCam(e.movementX, e.movementY, 0.0024); if (stick?.id === e.pointerId) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), q = Math.min(l, 48) || 1, k = clamp((q / 48 - 0.12) / 0.7, 0, 1); dx = dx / (l || 1); dy = dy / (l || 1); nub.style.transform = `translate(${dx * q}px,${dy * q}px)`; input.x = dx * k; input.z = dy * k; } if (look?.id === e.pointerId) { turnCam(e.clientX - look.x, e.clientY - look.y, touch ? 0.0062 : 0.0045); look.x = e.clientX; look.y = e.clientY; } });
const lift = (e) => { if (stick?.id === e.pointerId) { stick = null; input.x = input.z = 0; nub.style.transform = ''; Object.assign($('stick').style, { left: '', top: '' }); } if (look?.id === e.pointerId) look = null; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
const doEye = () => { const p = mine(); if (!p || carried(my)) return; const f = W.fwd(yaw, pitch), c = step.cam; if (target.near >= 1 && !p.cool) { flash = 0.5; buzz([20, 30, 50]); } send({ t: 'eye', cam: [c.x, c.y, c.z], f }); }, doShove = () => { const t = others.get(my); if (t && !mine().shove) t.push = 1; send({ t: 'shove', yaw: me.face }); }, doHand = () => { if (!act) return; if (S.key?.by === my) return trials.drop(send); if (act.k === 'key' && S.key?.by !== my) trials.grab(S); send({ t: 'hand', k: act.k, id: act.id }); };
for (const [id, fn] of [['jump', () => { me.buffer = 0.14; }], ['eye', doEye], ['shove', doShove], ['hand', doHand], ['trick', () => send({ t: 'trick' })]]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); fn(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => b.classList.remove('down')); }
addEventListener('keydown', (e) => { if (e.repeat || e.target.tagName === 'INPUT') return; keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); me.buffer = 0.14; } if (e.code === 'KeyE') doEye(); if (e.code === 'KeyF') doShove(); if (e.code === 'KeyC') send({ t: 'trick' }); if (e.code === 'Tab' || e.code === 'KeyN') { e.preventDefault(); book(); } if (e.code === 'KeyX' && open) closeCard(); if (e.code === 'KeyT' && open && !$('twist').hidden) $('twist').onclick(); if (e.code === 'KeyQ' || e.code === 'KeyR') doHand(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); addEventListener('contextmenu', (e) => e.preventDefault());
if (!touch) { $('stick').hidden = true; $('shove').textContent = 'Shove F'; $('jump').textContent = 'Space'; }

// ---- frame ----
let last = performance.now(), sent = 0, assist = 0, wasClose = false, stepY = 0; const arm = new Arm(W.SIDE), replay = new Replay(); const focus = V();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; time.value += dt; step(dt, time.value, now); quality.frame(dt); if (!away && (shadowKey !== actKey || (actKey && ++shadowN % 5 === 0))) { shadowKey = actKey; gl.shadowMap.needsUpdate = true; } gl.info.reset(); post.burst = flash > 0.05 ? flash : 0; post.render(scene, cam, time.value, house.dawn.value); }
let shadowKey = null, shadowN = 0; gl.shadowMap.autoUpdate = gl.info.autoReset = false;
function step(dt, t, now) {
  cull(cam.position.y < 4.4 && (cam.position.z > 11.8 || (cam.position.z > 8.6 && Math.cos(yaw) < -0.3))); house.glass.visible = cam.position.z > 9 && cam.position.y < 6;
  if (!S || S.phase === 'lobby' || S.phase === 'final') trials.lobby();
  if (!S || S.phase === 'lobby' || S.phase === 'final' || !mine()) { const a = t * 0.07; cam.position.set(Math.sin(a) * 6.2, 11.2 + Math.sin(t * 0.15) * 2, Math.cos(a) * 6.2); cam.lookAt(Math.sin(a + 2.6) * 6, 8.5, Math.cos(a + 2.6) * 6); if (S) { screens(mine()); if (!S.masks.length) for (const [n, s] of Object.entries(sets)) s.list.forEach((p, i) => { const e = W.EYES.find((q) => q.set === n).spots[0].loose[i]; p.g.position.set(...e.p); p.g.position.y += Math.sin(t + p.ph) * 0.3; p.g.scale.setScalar(e.s); p.g.rotation.set(p.tilt[0], p.tilt[1] + t * 0.1, p.tilt[2]); }); } for (const o of others.values()) o.show(false); masks.forEach((m) => { m.g.visible = m.stand.visible = m.tag.visible = false; }); return; }
  const p = mine(), m = carried(my), list = readActs(); masks.forEach((k) => { k.g.visible = true; });
  if (p.jump !== jumpId) { jumpId = p.jump; me.pos.set(...p.p); me.vel.set(0, 0, 0); me.face = yaw = p.yaw; me.top = p.p[1]; me.ground = true; pitch = 0.1; focus.set(me.pos.x, me.pos.y + W.FOCUS, me.pos.z); trials.reset(); }
  // me
  let ix = input.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), iz = input.z + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0); const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const stun = p.stun > 0 && p.stun > (now - at) / 1000; if (p.hide !== null) { if (Math.hypot(ix, iz) > 0.3 && now - outAt > 250) { outAt = now; send({ t: 'out' }); } me.pos.set(...p.p); me.vel.set(0, 0, 0); me.face = W.FRAMES[p.hide].r + Math.PI; me.buffer = 0; } if (stun || S.phase !== 'play' || p.climb > 0.4 || p.hide !== null) ix = iz = 0;
  near = solids.filter((b) => b.x1 > me.pos.x - 6 && b.x0 < me.pos.x + 6 && b.z1 > me.pos.z - 6 && b.z0 < me.pos.z + 6); for (let i = 0; i < 2; i++) move(dt / 2, ix, iz, m ? RULE.carry : RULE.walk, stun);
  while (W.looping(me.pos.toArray(), W.fwd(yaw, pitch), S.plan.loop)) { me.pos.x -= W.LOOP.step; others.get(my)?.slide(-W.LOOP.step); trials.looped(); }
  if (me.pos.y < -3) { me.pos.set(0, 0.1, 5); me.vel.set(0, 0, 0); }
  const md = list.find((a) => a.kind === 'mirror'); if (md) { const d = W.MDOOR[md.id]; if (Math.abs(me.pos.x - d.x) < 0.75 && Math.abs(me.pos.z - d.z) < 0.8 && me.pos.y < 1) { me.pos.set(...W.ARRIVE); me.vel.set(0, 0, 0); me.top = me.pos.y; yaw = me.face = 0; flash = 0.9; focus.set(me.pos.x, me.pos.y + 1.6, me.pos.z); buzz(40); } }
  if (now - sent > 50 && S.phase === 'play') { sent = now; send({ t: 'me', p: me.pos.toArray(), yaw: me.face, run: Math.hypot(me.vel.x, me.vel.z) > 0.5, air: !me.ground, jump: jumpId }); }
  // everyone, and the reflections pretending to be someone
  const cast = [...S.players, ...S.ghosts.map((g) => ({ ...g, on: true, ghost: true, hide: null, swing: 0, stun: 0, climb: 0, air: false }))];
  for (const [id, o] of others) if (!cast.some((q) => q.id === id)) { if (o.ghost) puff(o.pos.clone().add(V(0, 1, 0)), 26, { v: 2.2, up: 1.4, c: ['#cfe0ff', '#7a8fd8'], s: 0.07 }); o.dispose(); others.delete(id); }
  for (const q of cast) { let o = others.get(q.id); if (!o) { others.set(q.id, o = new Thief(scene, q.color)); o.pos.set(...q.p); o.swing = q.swing; if (q.ghost) { o.ghost = true; o.hold.add(masks[0].face.clone()); } } o.show(q.on && q.hide === null); if (q.id === my) { stepY = me.ground && Math.abs(me.pos.y - stepY) < 0.7 ? damp(stepY, me.pos.y, 20, dt) : me.pos.y; o.pos.set(me.pos.x, stepY, me.pos.z); o.vel.copy(me.vel); } else { const r = replay.at(q.id, now) || q, b = o.pos.clone(); o.pos.set(...r.p); o.turn = r.yaw; if (b.distanceTo(o.pos) > 3) b.copy(o.pos); o.vel.lerp(o.pos.clone().sub(b).divideScalar(dt || 0.016), 1 - Math.exp(-14 * dt)); if (q.swing !== o.swing) { o.swing = q.swing; o.push = 1; } } o.update(dt, { pos: o.pos, vel: o.vel, yaw: q.id === my ? me.face : o.turn, air: q.id === my ? !me.ground : q.air, stun: q.id === my ? stun : q.stun > 0, climb: q.climb, t: t + q.color.charCodeAt(2), floor: Math.max(0, W.floorBelow(solids, o.pos.x, o.pos.y + 0.3, o.pos.z)) }); }
  // camera
  lookIdle += dt; const sp = Math.hypot(me.vel.x, me.vel.z); if (touch && lookIdle > 1 && !look && sp > 3 && target.near < 0.6) { const d = wrap(me.face - yaw); if (Math.abs(d) < 2.2) yaw = wrap(yaw + d * (1 - Math.exp(-1.2 * dt))); }
  focus.x = me.pos.x; focus.z = me.pos.z; focus.y = damp(focus.y, me.pos.y + W.FOCUS, me.ground ? 13 : 18, dt); if (Math.abs(focus.y - me.pos.y - W.FOCUS) > 3) focus.y = me.pos.y + W.FOCUS;
  const close = (S.key && !S.key.by && !S.key.done && S.key.s < 1.2 && Math.hypot(S.key.p[0] - me.pos.x, S.key.p[2] - me.pos.z) < (wasClose ? 3.4 : 2.6) && Math.abs(S.key.p[1] - me.pos.y - 0.6) < 1.4), f = W.fwd(yaw, pitch), spot = S.phase === 'play' && [...W.EYES.map((e) => e.spots[S.plan.spot[e.id]]), W.INK[S.plan.ink]].find((s) => Math.hypot(s.p[0] - me.pos.x, s.p[1] - me.pos.y, s.p[2] - me.pos.z) < 1.6 && Math.abs(wrap(yaw - s.yaw)) < 0.5), want = (wasClose = close) ? 1.5 : spot ? spot.dist : 3.9;
  const eye = V(...arm.update(dt, near, focus, yaw, f, want, !!spot)), dist = arm.dist;
  target = S.phase === 'play' && !m && p.hide === null && S.key?.by !== my ? W.aim(S.plan, list, [eye.x, eye.y, eye.z], f) : { near: 0 }; if (view.ink !== 1) assist = damp(assist, target.near >= 1 && target.eye && l < 0.1 ? 1 : 0, 6, dt); if (S.phase === 'play' && p.hide === null) { spy(dt, p, [eye.x, eye.y, eye.z], f); if (view.ink === 1 && target.near < 1) { target = { near: 0, eye: W.INK[S.plan.ink].eye }; assist = damp(assist, l < 0.1 ? 1 : 0, 9, dt); } } if (target.eye && assist > 0.01) eye.lerp(V(...target.eye), assist * 0.9);
  step.cam = eye; cam.position.copy(eye); shake = Math.max(0, shake - dt * 1.1); cam.position.x += rr(shake * 0.16); cam.position.y += rr(shake * 0.16); cam.rotation.set(-pitch, yaw, 0); cam.updateMatrixWorld(); others.get(my).show(p.hide === null && view.ink !== 1); if (dist <= 0.7) others.get(my).root.visible = false; if (S.phase === 'play' && S.key) trials.update(dt, t, { S: { ...S, acts: list }, my, me, eye: [eye.x, eye.y, eye.z], f, solids, send, now }); house.rope.visible = house.beam.visible = S.open; 
  movePieces(dt, t, list, eye); showHouse(dt, t, list); showMasks(t, p); buttons(p, m); notes(p); screens(p);
  for (let i = 0; i < FX; i++) { const q = fx[i]; if (q.life > 0) { q.life -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.exp(-2.5 * dt)); q.p.addScaledVector(q.v, dt); } O.position.copy(q.p); O.rotation.set(0, 0, 0); O.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life / q.max * 1.6) : 0.0001); O.updateMatrix(); dust.setMatrixAt(i, O.matrix); } dust.instanceMatrix.needsUpdate = true;
  for (const q of rings) if (q.m.visible) { q.k += dt / q.dur; q.m.scale.setScalar(0.2 + (1 - (1 - Math.min(1, q.k)) ** 3) * q.to); q.m.material.opacity = Math.max(0, 1 - q.k); if (q.k >= 1) q.m.visible = false; }
  flash = damp(flash, 0, 6, dt); $('flash').style.opacity = flash.toFixed(2);
}
// Prepare everything behind the menu so nothing is loaded mid-game: reflections of the hall, all shaders, all textures.
{ const extra = new Thief(scene, '#d8344a'), env = new THREE.WebGLCubeRenderTarget(touch ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.1, 200, env); extra.show(false); masks.forEach((k) => { k.g.visible = k.stand.visible = false; }); house.glass.visible = false; eye.position.set(0, 5.2, 0); gl.shadowMap.needsUpdate = true; eye.update(gl, scene); const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromCubemap(env.texture).texture; scene.environmentIntensity = 0.9; pm.dispose(); env.dispose();
  extra.show(true); const seen = []; scene.traverse((o) => { seen.push([o, o.visible, o.frustumCulled, o.layers.mask]); o.visible = true; o.frustumCulled = false; o.layers.enable(0); }); cam.position.set(0, 5, 0); cam.updateMatrixWorld(); gl.shadowMap.needsUpdate = true; post.render(scene, cam, 0, 0); for (const [o, v, f, l] of seen) { o.visible = v; o.frustumCulled = f; o.layers.mask = l; } extra.dispose();
  // time a few real frames now and start at a resolution this device can hold
  house.glass.visible = false; cam.position.set(3, 2.4, 9); cam.rotation.set(0, 0.25, 0); cam.updateMatrixWorld(); const x = gl.getContext(), px = new Uint8Array(4), draw = (n) => { for (let i = 0; i < n; i++) { post.render(scene, cam, 0, 0); } gl.setRenderTarget(null); x.readPixels(0, 0, 1, 1, x.RGBA, x.UNSIGNED_BYTE, px); }; draw(2);
  for (;;) { const t = performance.now(); draw(6); if ((performance.now() - t) / 6 < 13 || quality.i >= 4) break; quality.i++; pickScale(quality.steps[quality.i], quality.i); draw(1); } }
requestAnimationFrame(frame);

// ---- menus ----
const asked = (new URLSearchParams(location.search).get('room') || '').toUpperCase().slice(0, 4); $('code').value = asked; $('name').value = store('name') || ''; const begin = (o) => { store('name', $('name').value); $('error').textContent = ''; connect({ name: $('name').value, ...o }); };
$('create').onclick = () => begin({ create: true }); $('enter').onclick = () => begin({ code: $('code').value }); $('more').onclick = () => send({ t: 'bot', n: 1 }); $('less').onclick = () => send({ t: 'bot', n: -1 }); $('start').onclick = $('again').onclick = () => send({ t: 'start' });
if (asked && asked === store('room') && store('token')) connect({ code: asked, token: store('token') });
window.__heist = { trials, get view() { return view; }, send, get act() { return act; }, get body() { return others.get(my); }, quality, gl, post, scene, camera: cam, house, dawn: house.dawn, get arm() { return arm.dist; }, rivals: () => [...others].filter(([id]) => id !== my).map(([id, o]) => ({ id, v: Math.hypot(o.vel.x, o.vel.z) })), me, W, info: gl.info, input, get S() { return S; }, get my() { return my; }, get target() { return target; }, get cam() { return step.cam; }, look(y, p) { yaw = y; pitch = p; lookIdle = 0; }, go(p, y) { me.pos.set(...p); me.vel.set(0, 0, 0); me.top = p[1]; if (y !== undefined) yaw = me.face = y; focus.set(p[0], p[1] + W.FOCUS, p[2]); } };
