import * as T from 'three';

// The camera is the brass mark. Three separate props share a projection on it.
const limit = (x) => Math.max(0, Math.min(1, x));
const HALF = 1.25,
  TOP = 3.25,
  PLANE = -0.75,
  TILT = 0.32;
const labels = ['Lamp', 'Balcony', 'Stair'];
const brass = 0xd8a75a,
  pale = 0xffdc92,
  timber = 0x311c24,
  ink = 0x0c1a21,
  teal = 0x13615d,
  claret = 0x941c36;

export function createModel(canvas, onChange) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 40);
  camera.position.set(0, 2.35 + 18 * Math.sin(TILT), 0.5 + 18 * Math.cos(TILT));
  camera.lookAt(0, 2.35, 0.5);
  camera.updateMatrixWorld();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const meshes = new Set(),
    materials = new Set(),
    textures = new Set();
  const track = (set, object) => {
    set.add(object);
    return object;
  };
  function group(parent = scene) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function mesh(parent, geometry, material, x, y, z) {
    const m = new T.Mesh(track(meshes, geometry), track(materials, material));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const paint = (color) => new T.MeshBasicMaterial({ color });
  // Instance the miniature woodwork by assembly. Each movable assembly
  // can change independently without rebuilding geometry on the phone.
  const boxGeo = track(meshes, new T.BoxGeometry());
  const roundGeo = track(meshes, new T.CylinderGeometry(0.5, 0.5, 1, 16));
  const sphereGeo = track(meshes, new T.SphereGeometry(0.5, 16, 10));
  const lacquer = track(materials, new T.MeshPhongMaterial({ specular: 0x6c5150, shininess: 32 }));
  const faux = track(materials, paint(0xffffff));
  function assembly(group, build) {
    const batches = new Map();
    function add(geo, color, x, y, z, w, h, d, angle = 0, mat = lacquer) {
      const key = geo.id + ':' + mat.id;
      if (!batches.has(key)) batches.set(key, { geo, mat, instances: [] });
      const matrix = new T.Matrix4()
        .makeRotationZ(angle)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z);
      batches.get(key).instances.push([matrix, new T.Color(color)]);
    }
    build(
      (...a) => add(boxGeo, ...a),
      (...a) => add(roundGeo, ...a),
      (...a) => add(sphereGeo, ...a),
    );
    for (const { geo, mat, instances } of batches.values()) {
      const m = new T.InstancedMesh(geo, mat, instances.length);
      instances.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      group.add(m);
    }
  }
  scene.add(new T.HemisphereLight(0xffedd4, 0x917abc, 1.3));
  const key = new T.DirectionalLight(0xffdaa5, 2.15);
  key.position.set(-5, 9, 5);
  const edge = new T.DirectionalLight(0x7bdcff, 2);
  edge.position.set(4, 6, -3);
  scene.add(key, edge);

  // Cutaway theatre, raised on an ebony plinth. Individual gilded cornices,
  // parquet, turned posts, footlights and a runner indicate the viewing line.
  assembly(scene, (box, post, orb) => {
    box(ink, 0, -0.31, 0.52, 10.65, 0.43, 6.55);
    box(brass, 0, -0.46, 0.52, 10.72, 0.05, 6.63);
    box(timber, 0, -0.12, 0.52, 10.52, 0.18, 6.48);
    box(pale, 0, -0.08, 0.52, 10.64, 0.06, 6.55);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 10; i++)
        box(
          [0x553837, 0x674039, 0x493036][(i * 23 + j * 17) % 3],
          i - 4.5,
          -0.015,
          j * 0.38 - 2.34,
          0.998,
          0.03,
          0.37,
        );
    box(claret, 0, 0.015, 1.42, 2.42, 0.035, 4.42);
    box(0x0b3138, 0, 2.63, -2.48, 10.1, 5.33, 0.18);
    box(ink, 0, 2.45, -2.34, 4.12, 4.92, 0.14);
    for (let i = -7; i <= 7; i++) box(0x124449, i * 0.26, 2.45, -2.24, 0.014, 4.83, 0.025);
    for (const s of [-1, 1]) {
      box(brass, s * 1.09, 0.04, 1.43, 0.03, 0.02, 4.3);
      box(0x163d3f, s * 4.95, 1.75, 0.45, 0.21, 3.5, 5.82);
      box(brass, s * 4.95, 3.5, 0.45, 0.27, 0.06, 5.85);
      for (const z of [3.36, 0.24, -2.31]) {
        const y = z < 0 ? 5.2 : 3.48;
        post(teal, s * 4.93, y / 2, z, 0.4, y, 0.4);
        for (const h of [0.14, 0.36, y - 0.28, y]) post(brass, s * 4.93, h, z, 0.52, 0.1, 0.52);
        orb(pale, s * 4.93, y + 0.2, z, 0.29, 0.4, 0.29);
      }
      // Backlit Venetian windows and scalloped drapes in the side wings.
      for (const x of [2.82, 3.85]) {
        box(ink, s * x, 2.92, -2.29, 0.92, 3.52, 0.11);
        box(0x74d6cd, s * x, 2.92, -2.21, 0.67, 3.24, 0.045, 0, faux);
        for (const dx of [-0.36, 0, 0.36]) box(brass, s * x + dx, 2.92, -2.15, 0.045, 3.38, 0.06);
        for (const y of [1.26, 2.05, 3.38, 4.0, 4.58]) box(timber, s * x, y, -2.11, 0.79, 0.055, 0.06);
        for (const sign of [-1, 1])
          box(timber, s * x + 0.165 * sign, 4.23, -2.07, 0.04, 0.6, 0.05, sign * 0.58);
      }
      for (let i = 0; i < 4; i++) {
        post(i % 2 ? claret : 0x68152b, s * (4.22 + i * 0.16), 2.46, -1.83, 0.25, 4.92, 0.26);
        post(brass, s * (4.22 + i * 0.16), 1.86, -1.83, 0.28, 0.12, 0.28);
      }
      for (const x of [2.1, 4.76]) {
        post(teal, s * x, 2.45, -1.96, 0.28, 4.9, 0.28);
        for (const y of [0.22, 0.55, 4.47, 4.77]) post(brass, s * x, y, -1.96, 0.43, 0.13, 0.43);
      }
      for (const x of [1.4, 2.42, 3.47, 4.42]) {
        post(brass, s * x, 0.09, 3.4, 0.2, 0.16, 0.2);
        orb(0xffedab, s * x, 0.21, 3.4, 0.15, 0.16, 0.15, 0, faux);
      }
      for (let i = 0; i < 4; i++) box(pale, s * (0.25 + i * 0.87), -0.27, 3.82, 0.09, 0.09, 0.03, 0.785);
    }
    for (const [h, c, d] of [
      [4.89, brass, 0.75],
      [5.06, timber, 0.83],
      [5.18, pale, 0.95],
      [5.29, teal, 0.78],
    ])
      box(c, 0, h, -2.14, 10.46, 0.13, d);
    for (let i = -10; i <= 10; i++) box(brass, i * 0.47, 4.75, -1.96, 0.18, 0.23, 0.32);
    for (const x of [-0.13, 0.13]) orb(brass, x, 0.04, 2.88, 0.17, 0.025, 0.42);
  });
  const lamp = group(),
    balcony = group(),
    stair = group();
  lamp.position.z = PLANE;
  balcony.position.set(0, TOP, PLANE);
  stair.position.z = PLANE;
  assembly(lamp, (box, post, orb) => {
    post(timber, 0, 0.1, 0, 0.53, 0.18, 0.53);
    post(brass, 0, 0.25, 0, 0.33, 0.2, 0.33);
    post(brass, 0, 1.4, 0, 0.13, 2.3, 0.13);
    for (const y of [0.49, 1.98, 2.45, 3.08]) post(pale, 0, y, 0, 0.28, 0.07, 0.28);
    post(0xffd775, 0, 2.76, 0, 0.42, 0.52, 0.42, 0, faux);
    for (const x of [-0.18, 0.18]) post(brass, x, 2.76, 0.1, 0.045, 0.55, 0.045);
    post(timber, 0, 3.12, 0, 0.56, 0.1, 0.56);
    orb(pale, 0, 3.22, 0, 0.17, 0.2, 0.17);
  });
  const light = new T.PointLight(0xffad45, 8, 5);
  light.position.set(0, 2.7, 0.6);
  lamp.add(light);
  assembly(balcony, (box, post, orb) => {
    box(timber, 0, 0.1, -0.49, 2 * HALF + 0.23, 0.2, 1.05);
    box(brass, 0, 0.2, 0, 2 * HALF + 0.3, 0.09, 0.13);
    for (let i = -5; i <= 5; i++) {
      post(teal, i * 0.24, 0.52, 0, 0.09, 0.62, 0.09);
      orb(brass, i * 0.24, 0.52, 0, 0.16, 0.2, 0.16);
    }
    box(pale, 0, 0.85, 0, 2 * HALF + 0.35, 0.09, 0.14);
    for (const x of [-HALF, HALF]) orb(pale, x, 0.95, 0, 0.16, 0.2, 0.16);
  });
  assembly(stair, (box, post, orb) => {
    for (let i = 0; i < 10; i++) {
      const y = TOP - ((i + 1) * TOP) / 10,
        z = (1.8 * i) / 10;
      box(timber, 0.48, y + 0.13, z, 0.9, 0.28, 0.37);
      box(claret, 0.48, y + 0.29, z, 0.66, 0.045, 0.37);
      box(brass, 0.48, y + 0.3, z + 0.185, 0.98, 0.04, 0.055);
      post(brass, 0.88, y + 0.55, z, 0.055, 0.52, 0.055);
      orb(pale, 0.88, y + 0.8, z, 0.09, 0.12, 0.09);
    }
    box(teal, 0, TOP / 2, 0, 0.19, TOP, 0.22);
    box(pale, 0, TOP / 2, 0.123, 0.045, TOP, 0.04);
    box(brass, 0, 0.22, 0, 0.32, 0.42, 0.34);
  });
  // Gold notches are the registration marks. Each completed piece fills a
  // separate side of the arch from the perspective of the brass footprints.
  assembly(scene, (box) => {
    for (let i = 0; i < 16; i++) {
      for (const x of [-HALF, HALF])
        box(0xd5b880, x, ((i + 0.5) * TOP) / 16, PLANE + 0.21, 0.039, 0.1, 0.04, 0, faux);
      box(0xd5b880, ((i + 0.5) / 8 - 1) * HALF, TOP, PLANE + 0.21, 0.078, 0.043, 0.04, 0, faux);
    }
  });
  const strips = [lamp, balcony, stair].map((g, i) => {
    const side = i !== 1;
    const m = mesh(g, boxGeo, paint(0xffd577), 0, side ? TOP / 2 : 0, 0.2);
    m.scale.set(side ? 0.055 : HALF * 2, side ? TOP : 0.055, 0.04);
    return m;
  });

  function sprite(parent, w, h, draw, overlay = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const texture = track(textures, new T.CanvasTexture(c));
    texture.colorSpace = T.SRGBColorSpace;
    const material = track(
      materials,
      new T.SpriteMaterial({
        map: texture,
        depthWrite: false,
        depthTest: !overlay,
        transparent: true,
      }),
    );
    const result = new T.Sprite(material);
    result.renderOrder = overlay ? 100 : 2;
    parent.add(result);
    return result;
  }
  const halo = sprite(
    lamp,
    128,
    128,
    (ctx) => {
      const r = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, '#fff3b2');
      r.addColorStop(0.28, '#ffba5560');
      r.addColorStop(1, '#ff842500');
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, 128, 128);
    },
    false,
  );
  halo.position.set(0, 2.76, 0.29);
  halo.scale.setScalar(1.8);
  halo.material.blending = T.AdditiveBlending;
  // A train of doorways recedes into the exit. Keep the vanishing point
  // aligned with the viewing mark rather than the geometric centre.
  const view = document.createElement('canvas');
  view.width = 384;
  view.height = 512;
  const ctx = view.getContext('2d');
  const bloom = ctx.createRadialGradient(192, 334, 8, 192, 334, 330);
  bloom.addColorStop(0, '#ffffde');
  bloom.addColorStop(0.3, '#95f8e8');
  bloom.addColorStop(0.76, '#1f8e8d');
  bloom.addColorStop(1, '#072531');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 384, 512);
  for (let i = 0; i < 9; i++) {
    const k = 0.94 * Math.pow(0.76, i);
    ctx.strokeStyle = '#fcf7c8';
    ctx.lineWidth = 3 * k;
    ctx.strokeRect(192 * (1 - k), 334 * (1 - k), 384 * k, 512 * k);
    ctx.strokeStyle = '#aaffff60';
    ctx.strokeRect(192 * (1 - k) + 8 * k, 334 * (1 - k) + 8 * k, 368 * k, 496 * k);
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = '#ffffeb';
    const r = 1 + (i % 3);
    ctx.fillRect((i * 189) % 384, (i * i * 57) % 512, r, r);
  }
  const map = track(textures, new T.CanvasTexture(view));
  map.colorSpace = T.SRGBColorSpace;
  const portal = mesh(
    scene,
    new T.PlaneGeometry(HALF * 2, TOP),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: 0 }),
    0,
    TOP / 2,
    PLANE - 0.04,
  );
  const handles = labels.map((name) =>
    sprite(scene, 288, 108, (ctx, w, h) => {
      ctx.fillStyle = '#062229';
      ctx.strokeStyle = '#ffda8f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(4, 6, w - 8, h - 21, 42);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 - 12, h - 15);
      ctx.lineTo(w / 2, h - 1);
      ctx.lineTo(w / 2 + 12, h - 15);
      ctx.fillStyle = '#ffda8f';
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + s * 101, 34);
        ctx.lineTo(w / 2 + s * 116, 49);
        ctx.lineTo(w / 2 + s * 101, 64);
        ctx.stroke();
      }
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = 'bold 45px Georgia,serif';
      ctx.fillStyle = '#fff3d4';
      ctx.fillText(name, w / 2, 51, 176);
    }),
  );
  const pawns = Array.from({ length: 6 }, () => {
    const g = group(),
      coat = track(materials, new T.MeshLambertMaterial());
    mesh(g, roundGeo, coat, 0, 0.17, 0).scale.set(0.2, 0.31, 0.2);
    mesh(g, sphereGeo, paint(0xffdcaa), 0, 0.41, 0).scale.setScalar(0.22);
    mesh(g, roundGeo, coat, 0, 0.53, 0).scale.set(0.25, 0.13, 0.25);
    mesh(g, roundGeo, coat, 0, 0.49, 0).scale.set(0.34, 0.035, 0.34);
    return { g, coat };
  });
  let width = 0,
    height = 0,
    units = 0,
    seconds = 0,
    drag = null,
    state = null;
  const v = new T.Vector3();
  function screen(x, y, z) {
    v.set(x, y, z).project(camera);
    return [((1 + v.x) * width) / 2, ((1 - v.y) * height) / 2];
  }
  const hit = [];
  function start(e) {
    if (!state || state.readonly || drag || e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const scores = hit.map(({ cx, cy, hw, hh, hx, hy }, i) => {
      if (state.locks[i]) return Infinity;
      const icon = Math.max(Math.abs(hx - x) / (handles[i].scale.x / units / 2 + 6), Math.abs(hy - y) / 24);
      const obj = Math.max(Math.abs(cx - x) / hw, Math.abs(cy - y) / hh);
      return Math.min(icon, obj);
    });
    const best = Math.min(...scores);
    if (best > 1) return;
    const i = scores.indexOf(best);
    drag = { i, id: e.pointerId, x: e.clientX, start: state.values[i], last: state.values[i] };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
  }
  function move(e) {
    if (e.pointerId !== drag?.id) return;
    const { i, x, start } = drag;
    if (state.readonly || state.locks[i]) {
      end(e);
      return;
    }
    drag.last = limit(start + (e.clientX - x) / Math.max(130, Math.min(width * 0.41, 270)));
    onChange(i, drag.last, false);
  }
  function end(e) {
    if (e.pointerId !== drag?.id) return;
    const { i, last } = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    if (!state.readonly && !state.locks[i]) onChange(i, last, true);
  }
  const listeners = {
    pointerdown: start,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
  };
  for (const [k, f] of Object.entries(listeners)) canvas.addEventListener(k, f);
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  function frame(dt, next) {
    const { values, targets, locks, players } = (state = next);
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(width, height, false);
      units = Math.max(11.55 / width, 8.3 / height);
      camera.right = (width * units) / 2;
      camera.left = -camera.right;
      camera.top = (height * units) / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
    if (!reduced) seconds += dt;
    const delta = targets.map((target, i) => (locks[i] ? 0 : values[i] - target));
    // Compress inward travel so neither upright can cross the other.
    lamp.position.x = -HALF + (delta[0] > 0 ? Math.tanh(delta[0] * 2.45) : delta[0] * 2.45);
    balcony.rotation.z = -delta[1] * 0.96;
    stair.position.x = HALF + (delta[2] < 0 ? Math.tanh(delta[2] * 2.45) : delta[2] * 2.45);
    light.intensity = 7.6 + 0.3 * Math.sin(seconds * 9);
    portal.material.opacity = locks.every(Boolean) ? 0.8 + 0.12 * Math.sin(seconds * 2) : 0;
    for (let i = 0; i < 3; i++) {
      const near = Math.abs(delta[i]) <= 0.055;
      strips[i].material.color.set(near ? 0x8fffea : 0xffd577);
      handles[i].visible = !locks[i] && !state.readonly;
      const x = [lamp.position.x, 0, stair.position.x + 0.48][i];
      const [cx, cy] = screen(x, i === 1 ? TOP + 0.45 : 1.55, i === 2 ? PLANE + 0.65 : PLANE);
      const size = Math.min(106, Math.max(78, 2.1 / units));
      const safe = Math.max(0, ((width - size - 14) * units) / 2);
      const sep = Math.max(1.5, units * (size * 0.5 + 8));
      const xHandle = Math.max(
        -safe,
        Math.min(safe, i === 1 ? 0 : i === 0 ? Math.min(-sep, x) : Math.max(sep, x)),
      );
      const yHandle = i === 1 ? 4.73 : i === 0 ? 1.3 : 1.76;
      const [hx, hy] = screen(xHandle, yHandle, PLANE);
      hit[i] = {
        cx,
        cy,
        hw: Math.max(22, (i === 1 ? 1.4 : 0.59) / units),
        hh: Math.max(26, (i === 1 ? 0.63 : 1.6) / units),
        hx,
        hy,
      };
      const h = handles[i];
      h.position.set(xHandle, yHandle, PLANE);
      h.scale.set(size * units, size * units * 0.375, 1);
      h.material.color.set(near ? 0x9fffe0 : 0xffffff);
      h.material.opacity = drag?.i === i ? 0.42 : 1;
    }
    pawns.forEach(({ g, coat }, i) => {
      const actor = players[i];
      g.visible = Boolean(actor?.p && actor.online !== false);
      if (!g.visible) return;
      coat.color.set(actor.color);
      const [x, y, z] = actor.p;
      g.position.set(
        Math.max(-4.4, Math.min(4.4, x * 0.17)),
        0.055 + Math.max(0, y * 0.048),
        Math.max(0.43, Math.min(3.16, 2.35 + z * 0.076)),
      );
    });
    renderer.render(scene, camera);
  }
  function dispose() {
    for (const [k, f] of Object.entries(listeners)) canvas.removeEventListener(k, f);
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    for (const resource of [...meshes, ...materials, ...textures]) resource.dispose();
    renderer.dispose();
  }
  return { frame, dispose };
}
