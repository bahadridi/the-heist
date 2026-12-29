// The six places that hide a clue, the frames, the double and the doors: how they look and what the hand button does.
import * as THREE from 'three';
import * as W from './shared.js';
import { reach } from './smooth.js';
import { Batch, G, solid, tex, ink, dark } from './kit.js';
import { paintedWord, plate, sheet, shadowDots } from './cards.js';
const GOLD = '#d9a441', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), layer = (g, n) => g.traverse((o) => o.layers.set(n)), paint = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// Riddles on brass plates: [where, turn, text]
const RIDDLES = { key: [[-25.92, 1.75, 7.2], Math.PI / 2, 'A thing is as big as you see it'], loop: [[25.92, 1.75, 0.72], -Math.PI / 2, ''], mirror: [[6.1, 1.75, 22.92], Math.PI, 'They can see it. You cannot'], ink: [[2.5, 1.75, 10.9], Math.PI, 'Somewhere in this hall, the mess is a word'], shadow: [[17.4, 1.75, 8.9], Math.PI, 'Ask the lamp what this junk really is'], giant: [[6.92, 1.75, 20.7], -Math.PI / 2, 'That shelf is closer than it looks'] }, LOOPS = ['Those who look ahead never arrive', 'Watch your step, and only your step'];

function keyShape(mat, thick = 1) { // one metre tall, standing on its teeth
  const g = new THREE.Group(), add = (geo, x, y, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.rotation.set(...r); g.add(m); };
  add(G.torus(0.15, 0.04, 32), 0, 0.31); add(G.torus(0.055, 0.022, 20), 0, 0.31); for (const s of [-1, 1]) add(G.box(0.1, 0.03, 0.03), s * 0.1, 0.31); add(G.cyl(0.055, 0.055, 0.05, 16), 0, 0.12); add(G.cyl(0.034, 0.034, 0.6, 16), 0, -0.18);
  add(G.box(0.17, 0.05, 0.045), 0.09, -0.44); add(G.box(0.13, 0.045, 0.045), 0.07, -0.35); add(G.box(0.04, 0.12, 0.045), 0.155, -0.4); g.scale.z = thick; return g;
}

export function buildTrials(scene, portraits) {
  const b = new Batch();
  // library: the safe and its key
  const [px, py, pz] = W.PLATE, key = new THREE.Group(), brass = solid('#c9973f', { metalness: 0.9, roughness: 0.3, emissive: '#6a3a00', emissiveIntensity: 0.4 }); key.add(keyShape(brass)); scene.add(key);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffc75a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }) })); scene.add(glint);
  b.add('grain', G.box(0.12, 4, 2.5), { at: [px, py + 0.05, pz], color: '#38210f' }); for (const s of [-1, 1]) b.add('plain', G.box(0.2, 4.1, 0.16), { at: [px, py + 0.05, pz + s * 1.25], color: GOLD }).add('plain', G.box(0.2, 0.16, 2.66), { at: [px, py + 0.05 + s * 2.02, pz], color: GOLD }); for (const y of [-1.7, 1.8]) for (const z of [-0.95, 0.95]) b.add('plain', G.ball(0.08, 10, 8), { at: [px + 0.07, py + y, pz + z], color: GOLD });
  const hole = keyShape(new THREE.MeshBasicMaterial({ color: '#020203' }), 0.02); hole.scale.set(3.1, 3.1, 0.06); hole.position.set(px + 0.075, py, pz); hole.rotation.y = Math.PI / 2; scene.add(hole);
  // gallery: a reading stand at the end of the corridor, and the darkness that hides how short it is
  const page = new THREE.MeshStandardMaterial({ color: '#efe3c6', emissive: '#c99a50', emissiveIntensity: 0.5 }), stand = (x, z, r) => { b.add('grain', G.cyl(0.05, 0.07, 1, 10), { at: [x, 0.5, z], color: '#38210f' }).add('grain', G.cyl(0.24, 0.28, 0.06, 20), { at: [x, 0.03, z], color: '#38210f' }); const m = new THREE.Mesh(G.box(0.5, 0.03, 0.4), page); m.position.set(x, 1.08, z); m.rotation.set(0, r, 0.45); scene.add(m); }; stand(W.LOOP.x1 - 0.6, 2.3, Math.PI);
  const veil = new THREE.Group(), murk = new THREE.MeshBasicMaterial({ color: '#020204', transparent: true, opacity: 0.4, depthWrite: false, fog: false }); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), murk); m.position.set(i * 0.6, 1.6, 2.3); m.rotation.y = -Math.PI / 2; m.renderOrder = 6; veil.add(m); } scene.add(veil);
  // mirror room: in the mirror every bust stares at a sheet that isn't in the room
  const msg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.19).scale(-1, 1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); msg.layers.set(3); scene.add(msg);
  const busts = W.BUSTS.map(([x, , z], i) => {
    b.add('stone', G.cyl(0.2, 0.25, 1.02, 18), { at: [x, 0.51, z], color: '#777061' }).add('plain', G.cyl(0.25, 0.25, 0.07, 18), { at: [x, 1.05, z], color: GOLD });
    const make = (n) => { const g = new THREE.Group(), s = new Batch(); const turned = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24);
      s.add('stone', turned([[0.001, 0], [0.12, 0], [0.1, 0.05], [0.24, 0.1], [0.25, 0.15], [0.19, 0.21], [0.075, 0.26], [0.062, 0.34], [0.001, 0.36]]), { size: [1.1, 1, 0.68], color: '#b5ad9c' })
        .add('stone', turned([[0.001, 0.27], [0.05, 0.28], [0.085, 0.325], [0.108, 0.39], [0.118, 0.46], [0.112, 0.53], [0.075, 0.585], [0.001, 0.605]]), { at: [0, 0, -0.02], size: [0.9, 1, 1.12], color: '#b5ad9c' })
        .add('stone', G.ball(0.13, 20, 14), { at: [0, 0.515, 0.022], size: [0.95, 0.86, 1.05], color: '#9c9484' }).add('stone', G.cone(0.03, 0.115, 4), { at: [0, 0.435, -0.158], rot: [0.22, Math.PI / 4, 0], color: '#b5ad9c' }).add('stone', G.box(0.15, 0.022, 0.04), { at: [0, 0.492, -0.134], color: '#a79f8f' }).add('stone', G.box(0.055, 0.012, 0.03), { at: [0, 0.348, -0.115], color: '#6b6456' });
      for (const e of [-1, 1]) s.add('stone', G.ball(0.02, 8, 6), { at: [e * 0.045, 0.462, -0.132], size: [1.2, 0.6, 0.5], color: '#3a342b' }).add('stone', G.ball(0.03, 8, 6), { at: [e * 0.106, 0.44, 0], size: [0.4, 1.1, 0.8], color: '#a79f8f' }); if (i % 2) s.add('stone', G.ball(0.062, 12, 8), { at: [0, 0.31, -0.098], size: [1, 1.3, 0.75], color: '#9c9484' }); s.build(g); g.position.set(x, 1.08, z); scene.add(g); layer(g, n); return g; };
    return { real: make(4), copy: make(3) };
  });
  // gallery: junk on strings, a lamp on a rail and a cloth. The shadow is a true projection from the lamp.
  const [sx, sy, sz] = W.SHADE.at, N = 420, junk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), solid('#8a6a42', { metalness: 0.55, roughness: 0.45 }), N), shade = new THREE.InstancedMesh(junk.geometry, new THREE.MeshBasicMaterial({ color: '#1a0f0a', fog: false }), N); shade.instanceMatrix = junk.instanceMatrix; for (const m of [junk, shade]) { m.frustumCulled = false; scene.add(m); } shade.matrixAutoUpdate = false; shade.renderOrder = 1;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(W.SHADE.w, W.SHADE.h), new THREE.MeshBasicMaterial({ map: tex(256, (x, n, h) => { const g = x.createRadialGradient(n / 2, h / 2, 8, n / 2, h / 2, n * 0.62); g.addColorStop(0, '#d9b57c'); g.addColorStop(0.6, '#94703f'); g.addColorStop(1, '#3a2716'); x.fillStyle = g; x.fillRect(0, 0, n, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,230,180,.05)'; x.fillRect(i * n / 9, 0, n / 14, h); } }, 180) })); cloth.position.set(sx, sy, sz + 0.03); cloth.rotation.y = Math.PI; scene.add(cloth);
  b.add('plain', G.cyl(0.045, 0.045, W.SHADE.w + 0.4, 10), { at: [sx, sy + W.SHADE.h / 2 + 0.05, sz], rot: [0, 0, Math.PI / 2], color: GOLD }).add('plain', G.box(4.4, 0.06, 0.08), { at: [sx, 0.75, 4.6], color: GOLD }); for (const x of [12.6, 16.8]) b.add('grain', G.cyl(0.05, 0.07, 0.75, 10), { at: [x, 0.37, 4.6], color: '#38210f' }); for (let i = 0; i < 5; i++) b.add('plain', G.box(0.05, 0.1, 0.14), { at: [12.7 + i, 0.78, 4.6], color: GOLD });
  const lampG = new THREE.Group(), flame = new THREE.Mesh(G.ball(0.09, 14, 10), new THREE.MeshBasicMaterial()); { const s = new Batch(); s.add('plain', G.cyl(0.03, 0.03, 0.9, 10), { at: [0, -0.52, 0], color: GOLD }).add('plain', G.cyl(0.14, 0.18, 0.08, 18), { at: [0, -0.94, 0], color: GOLD }).add('plain', G.torus(0.13, 0.015, 20), { color: GOLD }); s.build(lampG); lampG.add(flame); lampG.position.set(...W.SHADE.lamp(0)); scene.add(lampG); }
  const strings = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#4a4030', transparent: true, opacity: 0.45 })); scene.add(strings);
  function hang(stop, trait, value) { const L = W.SHADE.lamp(stop), dots = shadowDots(trait, value), O = new THREE.Object3D(), line = []; for (let i = 0; i < N; i++) { const d = dots[i]; if (!d) { O.scale.setScalar(0); O.updateMatrix(); junk.setMatrixAt(i, O.matrix); continue; } const k = 0.42 + 0.3 * ((i * 0.618) % 1), q = [sx - d[0] * 2.5, sy + d[1] * 2.5, sz]; O.position.set(...q.map((v, j) => L[j] + (v - L[j]) * k)); O.rotation.set(i, i * 2.1, 0); O.scale.setScalar(0.07 * k); O.updateMatrix(); junk.setMatrixAt(i, O.matrix); if (i % 9 === 0) line.push(...O.position.toArray(), O.position.x, 6.4, O.position.z); } junk.instanceMatrix.needsUpdate = true; strings.geometry.dispose(); strings.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); }
  function cast() { const [x, y, z] = lampG.position.toArray(), p = sz - 0.02, h = p - z; shade.matrix.set(h, 0, x, -x * p, 0, h, y, -y * p, 0, 0, p, -p * z, 0, 0, 1, -z); shade.matrixWorld.copy(shade.matrix); }
  // the false room: a small box on a shelf that only looks high
  { const p = W.GIANT.warp(30.8, 4.9, 19.3), m = new THREE.Mesh(G.box(0.16, 0.12, 0.24), page); m.position.set(...p); scene.add(m); }
  // frames to hide in
  const frames = W.FRAMES.map(({ at, r }, i) => { const g = new THREE.Group(), s = new Batch(); for (const k of [-1, 1]) s.add('plain', G.box(0.16, 2.05, 0.14), { at: [k * 0.74, 0, 0], color: GOLD }).add('plain', G.box(1.64, 0.16, 0.14), { at: [0, k * 0.98, 0], color: GOLD }); s.add('grain', G.box(1.4, 1.9, 0.03), { at: [0, 0, 0], color: '#140c07' }); s.build(g); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.82), portraits[(i * 2 + 1) % 6]); m.position.z = 0.025; m.visible = false; g.add(m); g.position.set(...at); g.rotation.y = r; scene.add(g); return m; });
  // the hatch over the rope
  const hatch = new THREE.Group(), iron = solid('#2a2d33', { metalness: 0.8, roughness: 0.5 }); for (let i = -3; i <= 3; i++) for (const r of [0, 1]) { const m = new THREE.Mesh(G.box(0.07, 0.07, 2.5), iron); m.position[r ? 'z' : 'x'] = i * 0.36; m.rotation.y = r * Math.PI / 2; hatch.add(m); } hatch.position.set(0, W.ROOF - 0.2, 0); scene.add(hatch);
  // doors that drop
  const doors = W.DOORS.map((d) => { const g = new THREE.Group(), s = new Batch(); s.add('panel', G.box(3, 3.2, 0.18), { at: [0, 1.6, 0], uv: 1.1, color: '#c8a08a' }); for (const y of [0.35, 1.6, 2.85]) s.add('plain', G.box(3, 0.1, 0.24), { at: [0, y, 0], color: '#2a3340' }); s.build(g); g.rotation.y = d.along ? 0 : Math.PI / 2; g.position.set(d.at[0], 3.3, d.at[2]); g.visible = false; scene.add(g); return g; });
  const plates = {}; for (const [k, [at, r, text]] of Object.entries(RIDDLES)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.28), solid('#fff', { map: paint(plate(text)), metalness: 0.5, roughness: 0.42, emissive: '#5a3a10', emissiveIntensity: 0.35 })); m.position.set(...at); m.rotation.y = r; scene.add(m); plates[k] = m; }
  const texts = LOOPS.map((t) => paint(plate(t))), words = {}, sheets = {}; b.build(scene);
  let ratio = 0, sent = 0, loops = 0, night = '', hung = '', inked = '', shown = ''; const at = V(0, -9, 0), local = { p: [0, 0, 0], s: 1 };

  const T = {
    holding: false, eye: [0, 0, 0], reset() { loops = 0; }, looped() { loops++; },
    // what the hand button would do right now
    nearest(S, my, me, p, f, carry) {
      if (S.phase !== 'play' || p.hide !== null) return null; if (S.key?.by === my) return { k: 'key', say: 'Let go' }; if (carry) return { k: 'mask', say: 'Drop' }; const q = me.pos.toArray();
      if (S.masks.some((m) => !m.by && Math.abs(m.p[1] - q[1]) < 1.6 && flat(m.p, q) < W.RULE.take)) return { k: 'mask', say: 'Take' };
      if (S.key && !S.key.done && !S.key.by && W.inLibrary(q)) { const e = T.eye, d = S.key.p.map((v, i) => v - e[i]), l = Math.hypot(...d); if (l < 9 && (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l > 0.93) return { k: 'key', say: 'Grab' }; }
      if (q[0] > W.LOOP.end + 1.6 && q[1] < 2) return { k: 'read', id: 'loop', say: 'Read' };
      if (q[0] > 11.6 && q[0] < 14 && q[2] > 17 && q[2] < 22) return { k: 'read', id: 'giant', say: 'Read' };
      if (q[1] < 1 && Math.abs(q[2] - 4.6) < 1.7 && q[0] > 12 && q[0] < 17.4) return { k: 'lamp', say: 'Slide' };
      if (q[2] > 20.6 && q[2] < 23 && q[1] < 2 && !p.doubled && Math.abs(q[0]) < 3.5 && f[2] > 0.5) return { k: 'double', say: 'Double' };
      const i = W.FRAMES.findIndex((o) => flat(o.at, q) < 1.5 && Math.abs(o.stand[1] - q[1]) < 1); return i >= 0 && !S.players.some((o) => o.hide === i) ? { k: 'frame', id: i, say: 'Hide' } : null;
    },
    grab(S) { const e = T.eye; ratio = S.key.s / Math.max(0.4, Math.hypot(...S.key.p.map((v, i) => v - e[i]))); },
    drop(send) { send({ t: 'key', p: local.p, s: local.s, drop: true }); },
    hint(S, my, me, p, act) {
      if (p.hide !== null) return 'You are a portrait. Move to step out'; const q = me.pos.toArray(), [x, , z] = q;
      if (S.key?.by === my) return W.keyFits(local.p, local.s) ? 'It fits. Let go' : local.s < W.KEYMIN ? 'Too small for the safe. Look at the safe from farther away' : 'Now aim it at the giant safe';
      for (const [k, [a, , text]] of Object.entries(RIDDLES)) if (flat(a, q) < 1.9 && Math.abs(q[1]) < 1.5) return `\u201c${k === 'loop' ? LOOPS[S.plan.loop] : text}\u201d`;
      if (act?.k === 'key') return 'Grab it from close and it stays that big in your eyes';
      if (act?.k === 'lamp') return 'The shadow changes when the lamp moves'; if (act?.k === 'double') return 'Send your reflection running with a mask'; if (act?.k === 'frame') return 'An empty frame. You would fit';
      if (x > 27 && z > W.LOOP.z0 && z < W.LOOP.z1 && x < W.LOOP.end) return loops > 7 ? (S.plan.loop ? 'Keep your eyes on the floor' : 'Try walking it backwards') : loops > 1 ? 'You have been here before' : null;
      return null;
    },
    lobby() { hatch.visible = true; veil.visible = key.visible = glint.visible = false; ink.on.value = 0; dark.value.set(0, 0, 0); },
    update(dt, t, { S, my, me, eye, f, solids, send, now }) {
      T.eye = eye; const held = S.key.by, mine = held === my, P = S.plan, id = S.code + S.night; if (mine && !T.holding && !ratio) T.grab(S); T.holding = mine; if (!mine) ratio = 0;
      if (night !== id) { night = id; const s = W.INK[P.ink], r = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw)), g = V(...s.f), u = r.clone().cross(g); ink.eye.value.set(...s.eye); ink.axes.value.set(r.x, u.x, g.x, r.y, u.y, g.y, r.z, u.z, g.z); msg.position.set(...W.MESSAGE[P.msg]); plates.loop.material.map = texts[P.loop]; busts.forEach(({ real, copy }, i) => { real.rotation.y = P.turns[i]; const [x, , z] = W.BUSTS[i], m = W.MESSAGE[P.msg]; copy.rotation.set(Math.atan2(m[1] - 1.5, Math.hypot(m[0] - x, m[2] - z)) * 0.8, Math.atan2(x - m[0], z - m[2]), 0, 'YXZ'); }); }
      const say = (c) => c.trait + '_' + c.value, c = S.clues; if (inked !== say(c.ink)) { inked = say(c.ink); const q = words[inked] ||= (() => { const q = new THREE.CanvasTexture(paintedWord(W.TRAITS[c.ink.trait][c.ink.value])); q.generateMipmaps = false; q.minFilter = THREE.LinearFilter; return q; })(); ink.map.value = q; } ink.on.value = 0.92;
      if (shown !== say(c.mirror)) { shown = say(c.mirror); msg.material.map = sheets[shown] ||= paint(sheet(c.mirror.trait, c.mirror.value)); msg.material.needsUpdate = true; }
      const h = P.stop + say(c.shadow); if (hung !== h) { hung = h; hang(P.stop, c.shadow.trait, c.shadow.value); }
      lampG.position.x = damp(lampG.position.x, W.SHADE.lamp(S.lamp)[0], 6, dt); cast();
      const off = (k) => S.acts.some((a) => a.kind === 'dark' && a.id === k) ? 1 : 0, d = dark.value; d.set(damp(d.x, off('lib'), 7, dt), damp(d.y, off('gal'), 7, dt), damp(d.z, off('mir'), 7, dt)); flame.material.color.setRGB(4, 2.4, 1).multiplyScalar(1 - d.y * 0.98); cloth.material.color.setScalar(1 - d.y * 0.95); shade.visible = d.y < 0.6; msg.material.color.setScalar(0.85 * (1 - d.z * 0.97));
      W.DOORS.forEach((q, i) => { const a = S.acts.find((o) => o.kind === 'door' && o.id === q.id), g = doors[i], y = a ? 0 : 3.3; if (a && a.age < 0.4 && g.position.y > 3) g.userData.v = 0; if (a) { g.userData.v = (g.userData.v || 0) + 34 * dt; g.position.y = Math.max(0, g.position.y - g.userData.v * dt); } else g.position.y = Math.min(y, g.position.y + 3 * dt); g.visible = g.position.y < 3.25; });
      // the held key slides to the farthest surface behind it and keeps the size it has in your eye
      if (mine) {
        let q = 40; for (const b of solids) if (!b.rail && !b.oneway && !b.prop) q = Math.min(q, reach(b, eye, f, 0)); q = Math.min(q / (1 + ratio * 0.12), 4 / ratio); local.s = Math.max(0.12, ratio * q); local.p = eye.map((v, i) => v + f[i] * q); const inside = W.inLibrary(me.pos.toArray());
        if (!inside || !W.inLibrary(local.p)) { local.p = [Math.max(-25.8, Math.min(-12, local.p[0])), local.p[1], Math.max(-7.8, Math.min(7.8, local.p[2]))]; if (!inside && now - sent > 300) { sent = now; T.drop(send); } }
        else if (now - sent > 70) { sent = now; send({ t: 'key', p: local.p, s: local.s }); }
        at.set(...local.p); key.scale.setScalar(local.s); key.rotation.y = Math.atan2(eye[0] - local.p[0], eye[2] - local.p[2]);
      } else if (S.key.done) { at.lerp(V(px + 0.12, py, pz), 1 - Math.exp(-9 * dt)); key.scale.setScalar(damp(key.scale.x, 3.1, 9, dt)); key.rotation.y = damp(key.rotation.y, Math.PI / 2, 9, dt); } else { const to = V(...S.key.p); at.distanceTo(to) > 6 ? at.copy(to) : at.lerp(to, 1 - Math.exp(-14 * dt)); key.scale.setScalar(damp(key.scale.x, S.key.s, 14, dt)); if (!held) key.rotation.y += dt * 0.6; }
      key.visible = true; key.position.copy(at); glint.position.set(at.x, at.y + key.scale.x * 0.31, at.z); glint.visible = !held && !S.key.done; glint.material.opacity = 0.35 + 0.3 * Math.sin(t * 3); glint.scale.setScalar(0.55 + key.scale.x * 0.5); brass.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 3);
      veil.visible = me.pos.x > 11 && me.pos.x < W.LOOP.end - 1 && f[0] > -0.3 && me.pos.y < 3 && me.pos.z < 9; veil.position.x = Math.max(me.pos.x + 6.2, 33);
      frames.forEach((m, i) => { m.visible = S.players.some((o) => o.hide === i); }); hatch.visible = !S.open; hatch.position.y = W.ROOF - 0.2;
    },
  };
  return T;
}
