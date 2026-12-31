import { counterfeit, upperWorld, mosaic, gildedGate } from './mirage.js';
import * as THREE from 'three';
import { G, Batch, tex, time } from './kit.js';
import { terraces } from './terraces.js';
import { firmament } from './firmament.js';
import { orrery } from './orrery.js';
import { buildPavilions } from './pavilions.js';
import { supported, deckHeight, spots } from './rules.js';
import { Thief } from './thief.js';
import { Post, Quality } from './post.js';
import { Arm } from './smooth.js';
import * as W from './shared.js';

const PI = Math.PI,
  clamp = THREE.MathUtils.clamp,
  damp = THREE.MathUtils.damp;
const V = (...args) => new THREE.Vector3(...args);
const gold = '#d9a441',
  wood = '#3a2413',
  ivory = '#cfc6b2';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const group = (parent, x, y, z) => {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};

// A painted sign with just enough contrast for a phone in daylight.
// Sprite size follows depth within limits so signs are readable across the hall.
function plaque(parent, text, x, y, z, color = '#ffda84') {
  const map = tex(
    512,
    (c, w, h) => {
      c.fillStyle = '#0a1119ee';
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(3, h / 2);
      c.lineTo(40, 5);
      c.lineTo(w - 40, 5);
      c.lineTo(w - 3, h / 2);
      c.lineTo(w - 40, h - 5);
      c.lineTo(40, h - 5);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff4d9';
      c.font = 'bold 65px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2, w - 96);
    },
    110,
  );
  const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false });
  const s = new THREE.Sprite(m);
  s.position.set(x, y, z);
  s.layers.set(4);
  parent.add(s);
  return s;
}

// A clockwork Victorian miniature suspended above a turned rosewood plinth.
// Keep the many window mullions and mouldings batched per material.
function automaton(scene) {
  const base = group(scene, 0, 0, 0.6);
  const stand = new Batch();
  for (const [r, R, y, h, color] of [
    [0.68, 0.84, 0.1, 0.2, wood],
    [0.72, 0.72, 0.23, 0.06, gold],
    [0.34, 0.63, 0.41, 0.31, wood],
    [0.36, 0.36, 0.59, 0.05, gold],
    [0.6, 0.34, 0.78, 0.34, wood],
    [0.81, 0.6, 0.99, 0.09, gold],
    [0.86, 0.86, 1.055, 0.06, wood],
    [0.84, 0.87, 1.1, 0.03, gold],
  ])
    stand.add('plain', G.cyl(r, R, h, 48), { at: [0, y, 0], color });
  stand.build(base);
  const rotor = group(base, 0, 1.33, 0),
    b = new Batch();
  const add = (geo, at, color, rot) => b.add('plain', geo, { at, color, rot });
  const light = (geo, at) => b.add('litGlass', geo, { at });
  const box = (x, y, z, w, h, d, c) => add(G.box(w, h, d), [x, y, z], c);
  add(G.cyl(0.82, 0.72, 0.1, 48), [0, 0, 0], wood);
  add(G.torus(0.805, 0.018, 64), [0, 0.045, 0], gold, [PI / 2, 0, 0]);
  box(0, 0.37, 0, 1.06, 0.6, 0.58, ivory);
  for (const y of [0.08, 0.35, 0.67]) box(0, y, 0, 1.11, 0.035, 0.63, gold);
  for (const side of [-1, 1]) {
    add(G.box(1.14, 0.035, 0.49), [0, 0.813, side * 0.155], '#1e343f', [side * 0.77, 0, 0]);
    box(0, 0.96, 0, 1.16, 0.04, 0.04, gold);
    for (const x of [-0.38, -0.19, 0, 0.19, 0.38]) {
      for (const y of [0.22, 0.515]) {
        if (!x && y === 0.22) continue;
        box(x, y, side * 0.296, 0.117, 0.218, 0.021, wood);
        light(G.box(0.084, 0.166, 0.014), [x, y, side * 0.316]);
        box(x, y, side * 0.326, 0.009, 0.18, 0.008, wood);
        box(x, y + 0.015, side * 0.326, 0.105, 0.01, 0.008, wood);
      }
    }
    box(0, 0.213, side * 0.305, 0.145, 0.265, 0.065, '#74182a');
    for (let j = 0; j < 5; j++)
      box(0, 0.14 - j * 0.02, side * (0.35 + j * 0.032), 0.18 + j * 0.025, 0.02, 0.045, ivory);
    const x = side * 0.52;
    for (const z of [-0.22, 0.22]) {
      const h = z > 0 ? 0.88 : 0.72;
      add(G.cyl(0.133, 0.138, h, 8), [x, h / 2, z], '#9b745a');
      for (const level of [0.08, 0.36, 0.63, h]) add(G.cyl(0.15, 0.15, 0.026, 8), [x, level, z], gold);
      for (const y of [0.22, 0.5]) light(G.cyl(0.138, 0.138, 0.115, 8), [x, y, z]);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        box(x + 0.138 * Math.cos(a), h / 2, z + 0.138 * Math.sin(a), 0.02, h, 0.02, wood);
      }
      add(G.cone(0.185, 0.43, 8), [x, h + 0.22, z], '#132334');
      add(G.ball(0.035, 10, 8), [x, h + 0.445, z], gold);
      add(G.cone(0.014, 0.114, 6), [x, h + 0.51, z], gold);
    }
  }
  box(0, 0.83, 0, 0.225, 0.46, 0.255, wood);
  add(G.cone(0.21, 0.33, 4), [0, 1.2, 0], '#1b3542', [0, PI / 4, 0]);
  add(G.ball(0.035, 10, 8), [0, 1.38, 0], gold);
  add(G.torus(0.071, 0.015, 24), [0, 0.93, 0.14], gold);
  // The 13-hour clock is the only moving detail besides the mechanism.
  for (let j = 0; j < 13; j++) {
    const a = (j * PI * 2) / 13;
    light(G.ball(0.0055, 6, 5), [0.054 * Math.sin(a), 0.93 + 0.054 * Math.cos(a), 0.147]);
  }
  add(G.cyl(0.065, 0.065, 0.012, 24), [0, 0.93, 0.136], '#112132', [PI / 2, 0, 0]);
  const hand = new THREE.Mesh(
    G.box(0.007, 0.054, 0.006).translate(0, 0.022, 0),
    new THREE.MeshBasicMaterial({ color: '#ffe9a4' }),
  );
  hand.position.set(0, 0.93, 0.15);
  rotor.add(hand);
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.53, 0.73, 0.18) });
  b.build(rotor, { cast: false, own: { litGlass: glass } });
  return (t, lobby) => {
    hand.rotation.z = reduced ? -0.58 : -0.55 * Math.floor(t);
    rotor.rotation.y = reduced ? 0.36 : lobby ? 0.16 + 0.54 * Math.sin(t * 0.26 + 0.5) : t * 0.34;
    rotor.position.y = 1.33 + (reduced ? 0 : 0.055 * Math.sin(t * 1.8));
  };
}

function doorway(scene, x, z, yaw, inverted = false) {
  const root = group(scene, x, 0, z);
  root.rotation.y = yaw;
  const b = new Batch();
  for (const d of [-1, 1]) {
    b.add('plain', G.cyl(0.105, 0.14, 2.52, 12), { at: [d, 1.27, 0], color: gold });
    b.add('plain', G.box(0.23, 0.18, 0.25), { at: [d, 2.45, 0], color: ivory });
    for (const h of [0.1, 0.35, 2.28]) b.add('plain', G.cyl(0.17, 0.18, 0.09), { at: [d, h, 0], color: gold });
  }
  for (const r of [1, 0.88])
    b.add('plain', new THREE.TorusGeometry(r, 0.053, 6, 32, PI), { at: [0, 2.49, 0], color: gold });
  b.add('plain', G.box(0.27, 0.27, 0.15), { at: [0, 3.47, 0], rot: [0, 0, PI / 4], color: gold });
  b.build(root, { cast: false });
  const shape = new THREE.Shape();
  shape.moveTo(-0.992, 0);
  shape.lineTo(0.992, 0);
  shape.absarc(0, 2.49, 0.992, 0, PI, false);
  shape.closePath();
  const mat = new THREE.ShaderMaterial({
    uniforms: { orientation: { value: inverted ? -1 : 1 }, t: time, brightness: { value: 0 } },
    side: THREE.DoubleSide,
    vertexShader:
      'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;
    uniform float t,brightness,orientation;
    void main(){
      vec2 p=q-vec2(0.,1.6);
      float d=max(abs(p.x),max(0.,-p.y-0.6));
      d=max(d,length(vec2(p.x,max(p.y-.89,0.))));
      float rail=1.-smoothstep(.008,.023,abs(d-.82));
      float ring=1.-smoothstep(.012,.028,abs(length(p)-.45));
      float pupil=1.-smoothstep(.083,.105,length(p));
      float eye=1.-smoothstep(.012,.042,abs(abs(p.y)+p.x*p.x*1.25-.19));
      // The three upper lashes point down only on a counterfeit gate.
      vec2 v=vec2(p.x,p.y*orientation);
      vec2 lash=vec2(abs(v.x)-.34*v.y,v.y-.59);
      float rays=(1.-smoothstep(.012,.029,min(abs(lash.x),abs(v.x))))*(1.-smoothstep(.11,.146,abs(lash.y)));
      float crown=abs(v.y-.625+abs(v.x)*.5);
      eye+=rays+(1.-smoothstep(.015,.04,crown))*step(abs(v.x),.33);
      float wash=sin(7.*p.x+2.*cos(3.*p.y+t)+2.*sin(p.y*4.-t));
      vec3 wood=vec3(.065,.017,.025)+vec3(.55,.33,.095)*(rail+ring+pupil+eye);
      vec3 light=vec3(.1,.64,.76)*(.62+wash*.22)+vec3(1.,.82,.32)*(rail+ring+pupil+eye+pow(clamp(d,0.,1.),8.)*2.);
      gl_FragColor=vec4(mix(wood,light,brightness),1.);
    }`,
  });
  root.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), mat));
  return { root, mat };
}

// Cylinder vs AABB with substepping, buffered jump and a stair step-up allowance.
const over = (b, x, z, r) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) < r;
function playerController() {
  const pos = V(0, 0, 4.4),
    vel = V();
  let yaw = 0,
    pitch = 0.1,
    ground = true,
    grace = 0,
    jump = 0;
  function place(p, angle = 0, tilt = 0.1) {
    pos.set(...p);
    vel.set(0, 0, 0);
    yaw = angle;
    pitch = tilt;
    ground = true;
    grace = jump = 0;
  }
  function update(dt, input, frozen, open, variant) {
    if (!frozen) {
      yaw = W.wrap(yaw - (input.dx || 0) * 0.005 - (input.turn || 0));
      pitch = clamp(pitch + (input.dy || 0) * 0.004, -0.72, 1.05);
      if (input.jump) jump = 0.14;
    }
    const x = frozen ? 0 : input.x || 0,
      z = frozen ? 0 : input.z || 0,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const speed = W.RULE.walk / Math.max(1, Math.hypot(x, z));
    const targetX = (x * c - z * s) * speed,
      targetZ = (-x * s - z * c) * speed;

    const n = Math.ceil(dt * 90),
      step = dt / n;
    for (let i = 0; i < n; i++) {
      const dx = targetX - vel.x,
        dz = targetZ - vel.z;
      const k = Math.min(1, ((ground ? 48 : 16) * step) / (Math.hypot(dx, dz) || 1));
      vel.x += dx * k;
      vel.z += dz * k;
      if (ground) grace = 0.1;
      if (grace > 0 && jump > 0) {
        vel.y = 6.7;
        grace = jump = 0;
        ground = false;
      }
      grace -= step;
      jump -= step;
      vel.y = Math.max(-24, vel.y - 20 * step);
      const x1 = pos.x + vel.x * step,
        z1 = pos.z + vel.z * step;
      if (supported(x1, pos.z, open, 0.36, variant)) pos.x = x1;
      else vel.x = 0;
      if (supported(pos.x, z1, open, 0.36, variant)) pos.z = z1;
      else vel.z = 0;
      // Deflect movement around the circular plinth while keeping a straight sprint viable.
      const r = Math.hypot(pos.x, pos.z - 0.6);
      if (pos.y < 1.18 && r < 1.13 && r > 0.0001) {
        const theta = Math.atan2(pos.x, pos.z - 0.6);
        const tangent = targetX * Math.cos(theta) - targetZ * Math.sin(theta);
        const slide = theta + Math.sign(tangent || 1) * Math.hypot(targetX, targetZ) * step * 0.28;
        pos.x = Math.sin(slide) * 1.13;
        pos.z = 0.6 + Math.cos(slide) * 1.13;
      }
      const floor = deckHeight(pos.x, pos.z, open, variant) ?? 0;
      pos.y += vel.y * step;
      ground = vel.y <= 0 && (pos.y <= floor || (ground && pos.y - floor < 0.43));
      if (ground) {
        pos.y = floor;
        vel.y = 0;
      }
    }
    return { p: pos.toArray(), yaw, pitch };
  }
  return { place, update, pos, vel };
}

export function createWorld(canvas) {
  const phone = matchMedia('(pointer: coarse)').matches;
  const gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.25;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(60, 1, 0.08, 240);
  cam.rotation.order = 'YXZ';
  cam.layers.enable(4);
  scene.fog = new THREE.FogExp2('#432e64', 0.009);
  const hemi = new THREE.HemisphereLight('#99b9ee', '#82604d', 1.22);
  const moon = new THREE.DirectionalLight('#afccff', 2.8);
  scene.add(hemi, moon, moon.target);
  moon.castShadow = true;
  moon.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 28, bottom: -28, near: 1, far: 52 });
  moon.shadow.normalBias = 0.06;
  moon.shadow.bias = -0.0006;
  moon.position.set(7, 26, 6);
  const bridge = terraces(scene),
    sky = firmament(scene),
    clock = orrery(scene),
    firstPavilion = scene.children.length,
    palace = buildPavilions(scene),
    upper = upperWorld(scene, scene.children.slice(firstPavilion)),
    double = counterfeit(),
    miniature = automaton(scene);
  // Tempered key light for the miniature and the guests around it.
  const lamp = new THREE.PointLight('#ffd498', 4.7, 5);
  lamp.position.set(1, 2.7, 2.04);
  scene.add(lamp);
  const shortcuts = doorway(scene, -5, -2.9, 0.4);
  mosaic(scene);
  const navigation = new THREE.Scene();
  // Draw the wayfinding and gate plates after bloom so moonlight cannot erase a name.
  const navLabel = (_, ...args) => plaque(navigation, ...args);
  const exit = gildedGate(scene, doorway, navLabel, false),
    decoy = gildedGate(scene, doorway, navLabel, true);
  const serviceA = doorway(scene, -16, 5.65, PI),
    serviceB = doorway(scene, 16, 5.65, PI);
  const signs = [
    [plaque(scene, 'Library', -16.8, 3.1, 0), 'library'],
    [plaque(scene, 'Gallery', -5, 6, -20), 'gallery'],
    [plaque(scene, 'Mirrors', 16.8, 3.1, 0), 'mirror'],
    [plaque(scene, 'Dollhouse', 0, 3.4, 0.6), 'model'],
    [plaque(scene, 'Painted door', -5, 3.93, -2.9), 'shortcut'],
    [plaque(scene, 'Gallery', 0, 6, -16), 'north'],
    [plaque(scene, 'To mirrors', -16, 3.9, 5.65), 'service'],
    [plaque(scene, 'To library', 16, 3.9, 5.65), 'service'],
    [plaque(scene, 'Library', -9, 2, 0), 'library'],
    [plaque(scene, 'Mirrors', 9, 2, 0), 'mirror'],
    ...[-16, 16].map((x) => [plaque(scene, 'Gallery', x, 4, -10), 'gallery']),
  ];
  // Directions are fixed at the approach, even if the facade is off screen.
  const directions = [
    plaque(navigation, '‹ Library', 0, 0, 0),
    plaque(navigation, 'Mirrors ›', 0, 0, 0),
    plaque(navigation, '‹ Mirrors', 0, 0, 0),
    plaque(navigation, 'Library ›', 0, 0, 0),
  ];
  for (const s of directions) {
    s.material.depthTest = false;
    s.renderOrder = 15;
  }
  // Mark the three wings on the brass compass rose below the model.
  const compass = tex(768, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#ffda85';
    ctx.strokeStyle = '#cba562';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    ctx.font = 'bold 35px Georgia, serif';
    ['GALLERY', 'MIRRORS', 'ORRERY', 'LIBRARY'].forEach((name, i) => {
      ctx.save();
      ctx.rotate((i * PI) / 2);
      ctx.fillText(name, 0, -250);
      ctx.beginPath();
      ctx.moveTo(0, -348);
      ctx.lineTo(-19, -290);
      ctx.lineTo(0, -302);
      ctx.lineTo(19, -290);
      ctx.fill();
      ctx.restore();
    });
    for (let i = 0; i < 72; i++) {
      ctx.rotate(PI / 36);
      ctx.beginPath();
      ctx.moveTo(0, -232);
      ctx.lineTo(0, -232 + (i % 3 ? 9 : 20));
      ctx.stroke();
    }
  });
  const rose = new THREE.Mesh(
    new THREE.PlaneGeometry(6.7, 6.7),
    new THREE.MeshBasicMaterial({ map: compass, transparent: true, depthWrite: false }),
  );
  rose.position.set(0, 0.085, 0.6);
  rose.rotation.x = -PI / 2;
  scene.add(rose);
  const rings = ['library', 'gallery', 'mirror', 'door', 'model'].map((name, i) => {
    const [x, y, z] = spots[name];
    const m = new THREE.Mesh(
      new THREE.RingGeometry(i === 4 ? 1.28 : 1.015, i === 4 ? 1.33 : 1.07, 56),
      new THREE.MeshBasicMaterial({ color: '#ffd478', transparent: true, depthWrite: false }),
    );
    m.position.set(x, y + 0.09, z);
    m.rotation.x = -PI / 2;
    scene.add(m);
    return m;
  });
  // Everyone sees one spectral staircase, even when several players move it simultaneously.
  const stairs = new THREE.InstancedMesh(
    G.box(0.63, 0.12, 2.1),
    new THREE.MeshBasicMaterial({
      color: '#a4edff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    15,
  );
  scene.add(stairs);
  for (let i = 0; i < 15; i++)
    stairs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 0.52 - 3.64, i * 0.32, 0));
  const post = gl.extensions.has('EXT_color_buffer_float') ? new Post(gl, 0) : null;
  let scale = 1,
    width = 0,
    height = 0;
  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    const ratio = Math.min(devicePixelRatio, phone ? 1.5 : 1.4, Math.sqrt(2100000 / (width * height))) * scale;
    gl.setPixelRatio(ratio);
    gl.setSize(width, height, false);
    post?.size(canvas.width, canvas.height);
    cam.aspect = width / height;
  }
  const quality = new Quality(
    (v, i) => {
      scale = v;
      if (post) {
        post.haze = i < 2;
        post.bloom = i < 4;
      }
      resize();
    },
    [1, 0.85, 0.72, 0.62, 0.52],
  );
  resize();

  const cameraBoxes = [
    { x0: -0.8, x1: 0.8, y0: 0, y1: 2.7, z0: -0.2, z1: 1.4 },
    { x0: -22, x1: -20.8, z0: -6, z1: 6, y0: 0, y1: 12 },
    { x0: 20.8, x1: 22, z0: -6, z1: 6, y0: 0, y1: 12 },
    { x0: -8, x1: 8, z0: -25, z1: -23.8, y0: 3, y1: 20 },
  ];
  const me = playerController(),
    arm = new Arm(W.SIDE),
    focus = V();
  const cast = new Map();
  let wasPlaying = false,
    lastPulse = 0,
    burst = 0,
    shadowAge = 0;
  function actors(players, ownId, viewId, pose, dt, t, variant) {
    for (const [id, o] of cast)
      if (!players.some((q) => q.id === id)) {
        o.label.material.map.dispose();
        o.label.material.dispose();
        scene.remove(o.label);
        o.dispose();
        cast.delete(id);
      }
    for (const q of players) {
      let o = cast.get(q.id);
      if (!o) {
        o = new Thief(scene, q.color || '#eeac44');
        o.pos.set(...q.p);
        o.label = plaque(scene, q.name || 'Guest', 0, 0, 0, q.color);
        cast.set(q.id, o);
      }
      const local = q.id === ownId;
      const prev = o.pos.clone(),
        target = local ? me.pos : V(...q.p);
      const dist = prev.distanceTo(target);
      if (local || dist > 2.6) o.pos.copy(target);
      else o.pos.lerp(target, 1 - Math.exp(-19 * dt));
      if (local) o.vel.copy(me.vel);
      else if (dist > 2.6) o.vel.set(0, 0, 0);
      else o.vel.lerp(o.pos.clone().sub(prev).divideScalar(dt), 1 - Math.exp(-12 * dt));
      const floor = deckHeight(o.pos.x, o.pos.z, true, variant) ?? 0;
      const moving = Math.hypot(o.vel.x, o.vel.z) > 0.6;
      o.update(dt, {
        pos: o.pos,
        vel: o.vel,
        yaw: moving ? Math.atan2(-o.vel.x, -o.vel.z) : local ? pose.yaw : q.yaw || 0,
        air: o.pos.y > floor + 0.25,
        stun: false,
        climb: 0,
        t,
        floor,
      });
      o.show(q.online !== false && (q.id !== viewId || arm.dist > 0.76));
      if (q.impostor) o.shade.visible = false;
      o.label.position.copy(o.pos);
      o.label.position.y += 2.27;
      const size = clamp(cam.position.distanceTo(o.pos) * 0.15, 0.83, 2.4);
      o.label.scale.set(size, size * 0.215, 1);
      o.label.visible = q.id !== viewId && q.online !== false;
    }
  }

  function frame(delta, state, input = {}) {
    const dt = clamp(delta || 0.016, 0.001, 0.09),
      t = (time.value += dt);
    if (width !== (canvas.clientWidth || innerWidth) || height !== (canvas.clientHeight || innerHeight))
      resize();
    quality.frame(delta);
    const local = state?.players?.find((q) => q.id === state.me);
    const playing = state?.phase === 'play' && !!local;
    const view = state?.players?.find((q) => q.id === state.view && q.online !== false) || local;
    const spying = playing && view.id !== local.id;
    if (playing && !wasPlaying) me.place(local.p, local.yaw || 0, local.pitch ?? 0.1);
    if (playing && input.warp) {
      const bounced = input.warp[0] === 0 && input.warp[2] === -2.5;
      me.place(input.warp, bounced ? 0 : local.yaw || 0, bounced ? -0.07 : (local.pitch ?? -0.07));
    }
    const variant = state?.variant ?? 0;
    const pose = me.update(dt, input, !playing || input.freeze || spying, !!state?.open, variant);
    const effect = playing ? state.mirage : null;
    const turning = upper(effect, spying ? view.p : pose.p, dt);
    const fov = playing ? (cam.aspect < 1 ? 80 : 62) : 43;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    miniature(t, !playing);
    const players = playing ? state.players : [];
    if (playing) {
      const [x, y, z] = spying ? view.p : pose.p;
      const yaw = spying ? view.yaw || 0 : pose.yaw,
        pitch = spying ? view.pitch || 0 : pose.pitch;
      const nextY = y + W.FOCUS;
      focus.set(x, Math.abs(nextY - focus.y) > 1 || !wasPlaying ? nextY : damp(focus.y, nextY, 18, dt), z);
      const nearby = cameraBoxes.filter((b) => over(b, x, z, 6));
      cam.position.set(...arm.update(dt, nearby, focus, yaw, W.fwd(yaw, pitch), 3.9, false));
      // The camera shoulder can still graze the curved podium at its corners.
      if (cam.position.y < 2.8 && Math.hypot(cam.position.x, cam.position.z - 0.6) < 0.96) {
        cam.position.copy(focus);
        arm.dist = 0.3;
      }
      cam.rotation.set(-pitch, yaw, 0);
    } else {
      const a = reduced ? 0 : Math.sin(0.12 * t),
        wide = cam.aspect > 1.1;
      cam.position.set(wide ? -9 + a * 1.5 : -1.5 + a, wide ? 5.1 : 6.1, wide ? 12 : 13.5);
      cam.lookAt(wide ? 6 : 0, wide ? 6.4 : 1.8, -10);
    }
    cam.updateMatrixWorld();
    const impostor = double(effect, players, spying ? view.p : pose.p, dt);
    actors(impostor ? [...players, impostor] : players, state?.me, view?.id, pose, dt, t, variant);
    const seconds = reduced ? 0 : t;
    clock(seconds);
    sky(seconds);
    palace(seconds);
    bridge(dt, playing && state.open, variant);
    const lit = !!(playing && (spying ? state.viewExit : state.exit));
    const gate = state?.gate ?? 4.8;
    exit(gate, lit, seconds, cam);
    decoy(-gate, lit && effect?.kind === 'exit', seconds, cam);
    const atApproach =
      playing && !spying && Math.abs(pose.p[0]) < 7.4 && pose.p[2] > 3.2 && Math.cos(pose.yaw) > 0.74;
    const half = cam.aspect * Math.tan((cam.fov * PI) / 360) * 3;
    for (let i = 0; i < directions.length; i++) {
      const s = directions[i],
        side = i % 2 ? 1 : -1;
      s.visible = atApproach && i >= 2 === turning;
      if (atApproach) {
        s.position
          .set(half * (width < 540 ? 0.69 : 0.78) * side, 0.32 * Math.tan((cam.fov * PI) / 360) * 3, -3)
          .applyMatrix4(cam.matrixWorld);
        const w = 2 * half * clamp(128 / width, 0.098, 0.265);
        s.scale.set(w, w * 0.215, 1);
      }
    }
    for (const i of [0, 2, 8, 9]) {
      const wing = (i === 0 || i === 8 ? -1 : 1) * (turning ? -1 : 1);
      signs[i][0].position.x = wing * (i < 3 ? 16.8 : 9);
    }
    shortcuts.mat.uniforms.brightness.value = 0.48;
    serviceA.root.visible = serviceB.root.visible = !!state?.open;
    serviceA.mat.uniforms.brightness.value = serviceB.mat.uniforms.brightness.value = 0.8;
    signs.forEach(([s, id], index) => {
      const d = cam.position.distanceTo(s.position);
      s.visible =
        playing &&
        !spying &&
        d > 1.5 &&
        (id !== 'service' || state.open) &&
        (id !== 'north' || (state.open && !lit)) &&
        (id !== 'gallery' || !lit) &&
        !(atApproach && (id === 'library' || id === 'mirror')) &&
        (id !== 'shortcut' || state.doorReady) &&
        (index < 8 ? d < (id === 'north' ? 38 : 23) : d < 14) &&
        !(index < 3 && d > 14 && index !== 1);
      if (index === 1 && state?.open && Math.abs(pose.p[0]) < 5 && pose.p[2] > -12) s.visible = false;
      if (index === 5 && atApproach) s.visible = false;
      if (index === 4 && atApproach && cam.aspect < 0.8) s.visible = false;
      const sz = clamp(d * (cam.aspect < 1 ? 0.2 : 0.21), 1.12, 4.35);
      s.scale.set(sz, sz * 0.215, 1);
      s.material.color.set(state?.solved?.includes(id) ? '#50faca' : 'white');
    });
    rings.forEach((m, i) => {
      m.visible = playing;
      m.material.opacity = 0.72 + (reduced ? 0 : 0.24 * Math.sin(2.5 * t + i));
    });
    if (playing && wasPlaying && state.pulse > lastPulse) burst = 1;
    lastPulse = state?.pulse || 0;
    burst = playing ? Math.max(0, burst - dt * 0.4) : 0;
    stairs.visible = burst > 0;
    if (stairs.visible) {
      stairs.position.set(0, 1.1, -9);
      stairs.rotation.y = reduced ? 0 : PI * (burst - 0.5);
      stairs.material.opacity = 0.47 * Math.sin(PI * burst);
    }
    shadowAge += dt;
    if (wasPlaying !== playing || shadowAge > (playing ? 0.16 : 0.45)) {
      gl.shadowMap.needsUpdate = true;
      shadowAge = 0;
    }
    wasPlaying = playing;
    if (post) post.render(scene, cam, t, 0);
    else gl.render(scene, cam);
    if (playing && (atApproach || lit)) {
      gl.autoClear = false;
      gl.clearDepth();
      gl.render(navigation, cam);
      gl.autoClear = true;
    }
    return pose;
  }
  return { frame };
}
