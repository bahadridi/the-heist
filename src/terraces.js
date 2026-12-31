import * as T from 'three';
import { Batch, G, tex, bakeLight } from './kit.js';
import { decks, ramps, span, sidePaths, pathHeight } from './rules.js';

const pi = Math.PI,
  brass = '#c99447',
  jasper = '#153847',
  rim = '#573934';
export function terraces(scene) {
  const b = new Batch(),
    stairs = new T.Group(),
    dynamic = new Batch(),
    lamps = [];
  scene.add(stairs);
  const glow = new T.MeshBasicMaterial({ color: new T.Color(1.24, 0.53, 0.1) });
  const ice = new T.MeshBasicMaterial({ color: new T.Color(0.25, 1.5, 1.9) });
  const put = (batch, g, x, y, z, color, rot = [0, 0, 0], map = 'plain') =>
    batch.add(map, g, { at: [x, y, z], rot, color });
  function box(batch, x, y, z, w, h, d, c, map) {
    put(batch, G.box(w, h, d), x, y, z, c, [0, 0, 0], map);
  }
  const floorMap = tex(512, (c, w) => {
    c.fillStyle = '#183343';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate(i * 128 + 64, j * 128 + 64);
        c.fillStyle = (i + j) % 2 ? '#285565' : '#234a5a';
        c.fillRect(-63, -63, 126, 126);
        c.strokeStyle = '#c7a361';
        c.lineWidth = 2;
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          let a = (k * pi) / 4 + pi / 8;
          c.lineTo(Math.cos(a) * 68, Math.sin(a) * 68);
        }
        c.closePath();
        c.stroke();
        c.rotate(pi / 4);
        c.fillStyle = '#143443';
        c.fillRect(-14, -14, 28, 28);
        c.strokeRect(-14, -14, 28, 28);
        c.restore();
      }
  });
  const tile = new T.MeshStandardMaterial({ map: floorMap, roughness: 0.46, metalness: 0.12 });
  function post(x, y, z) {
    put(b, G.cyl(0.1, 0.17, 1.15, 8), x, y + 0.575, z, brass);
    put(b, G.cyl(0.21, 0.13, 0.15, 8), x, y + 1.19, z, brass);
    put(b, G.ball(0.133, 10, 8), x, y + 1.37, z, 'white', undefined, 'lit');
    lamps.push({ p: [x, y + 1.36, z], r: 3.2, i: 1.6, c: [1, 0.4, 0.1] });
  }
  function rail(x, z, X, Z, y) {
    let len = Math.hypot(X - x, Z - z),
      angle = -Math.atan2(Z - z, X - x);
    for (let h of [0.15, 0.88, 1])
      put(b, G.box(len, 0.065, 0.08), (x + X) / 2, y + h, (z + Z) / 2, brass, [0, angle, 0]);
    let n = Math.ceil(len / 3.2);
    for (let j = 0; j <= n; j++) {
      post(x + ((X - x) * j) / n, y, z + ((Z - z) * j) / n);
      if (j < n)
        put(
          b,
          G.torus(0.31, 0.026, 16),
          x + ((X - x) * (j + 0.5)) / n,
          y + 0.52,
          z + ((Z - z) * (j + 0.5)) / n,
          brass,
          [0, angle, 0],
        );
    }
  }
  for (const [i, [a, e, n, s, y]] of decks.entries()) {
    const x = (a + e) / 2,
      z = (n + s) / 2,
      w = e - a,
      d = s - n;
    box(b, x, y - 0.46, z, w, 0.84, d, jasper);
    for (const h of [-0.09, -0.67]) box(b, x, y + h, z, w + 0.12, 0.07, d + 0.12, brass);
    const geo = new T.PlaneGeometry(w, d),
      uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (uv.getX(j) * w) / 7, (uv.getY(j) * d) / 7);
    const plane = new T.Mesh(geo, tile);
    plane.rotation.x = -pi / 2;
    plane.position.set(x, y, z);
    plane.receiveShadow = true;
    scene.add(plane);
    if (i <= 3) {
      for (const [r, Y, h] of [
        [0.6, -1.5, 1.4],
        [0.37, -3, 1.6],
        [0.2, -4.2, 0.8],
      ]) {
        put(b, G.cyl(r * w, r * w * 0.45, h, 8), x, y + Y, z, Y === -3 ? rim : jasper, [0, pi / 8, 0]);
        put(b, G.torus(r * w * 0.55, 0.09), x, y + Y - 0.43 * h, z, brass, [pi / 2, 0, 0]);
      }
      put(b, G.cyl(1.6, 0.02, 4, 8), x, y - 6, z, brass);
    }
  }
  // Interlocking outer balustrades keep both stair approaches unobstructed.
  for (const q of [-1, 1]) {
    rail(q * 2, -4, q * 3.5, -4, 0);
    rail(q * 6.5, -4, q * 8, -4, 0);
    rail(q * 8, -4, q * 8, -2, 0);
    rail(q * 8, 2, q * 8, 12, 0);
    for (const z of [-2, 2]) rail(q * 8, z, q * 10, z, 0);
    rail(q * 10, -2, q * 10, -6, 0);
    rail(q * 10, 2, q * 10, 6, 0);
    rail(q * 10, -6, q * 14, -6, 0);
    rail(q * 18, -6, q * 22, -6, 0);
    rail(q * 10, 6, q * 22, 6, 0);
    rail(q * 19, -14, q * 19, -22, 3);
    rail(q * 19, -22, q * 13, -22, 3);
    for (const z of [-21, -17]) rail(q * 13, z, q * 8, z, 3);
    rail(q * 8, -14, q * 2, -14, 3);
  }
  rail(-8, 12, 8, 12, 0);
  // Gold-edged velvet paths. Slender inlay stays readable in a phone viewport.
  function runner(x, z, y, w, d, c) {
    box(b, x, y + 0.012, z, w, 0.018, d, c, 'carpet');
    for (let side of [-1, 1])
      for (let gap of [0.065, 0.16]) {
        const wide = w > d;
        box(
          b,
          x + (wide ? 0 : side * (w / 2 - gap)),
          y + 0.025,
          z + (wide ? side * (d / 2 - gap) : 0),
          wide ? w : 0.032,
          0.018,
          wide ? 0.032 : d,
          brass,
        );
      }
  }
  runner(0, 0, 0, 34, 2.75, '#8e2446');
  runner(0, -19, 3, 32, 2.75, '#853043');
  for (const side of [-1, 1]) runner(16 * side, -3.5, 0, 2.55, 5, '#55254a');
  // A midnight-blue compass dial with slender brass rays.
  put(b, G.cyl(3.53, 3.53, 0.04, 80), 0, 0.038, 0.6, '#0d2230');
  for (const r of [1.5, 2.08, 3.14, 3.38, 3.5])
    put(b, G.torus(r, 0.024, 72), 0, 0.066, 0.6, brass, [pi / 2, 0, 0]);
  for (let i = 0; i < 48; i++) {
    const a = (i * pi) / 24;
    put(
      b,
      G.box(0.046, 0.023, i % 3 ? 0.18 : 0.44),
      Math.sin(a) * 2.89,
      0.065,
      0.6 + Math.cos(a) * 2.89,
      brass,
      [0, a, 0],
    );
  }
  function flight(batch, [a, e, n, s], lit) {
    const count = 18,
      d = (s - n) / count,
      x = (a + e) / 2;
    for (let i = 0; i < count; i++) {
      let z = s - (i + 0.5) * d,
        y = (3 * (i + 1)) / count;
      box(batch, x, y - 0.14, z, e - a, 0.28, d + 0.012, lit ? '#1c6070' : jasper);
      box(batch, x, y - 0.04, z + d / 2, e - a, 0.065, 0.036, 'white', lit ? 'ice' : 'lit');
      box(batch, x, y + 0.01, z, 2.5, 0.016, d, '#803450', 'carpet');
      for (const q of [-1, 1]) {
        box(batch, x + q * 1.19, y + 0.025, z, 0.04, 0.015, d, brass);
        if ((lit || q * x > 0 || Math.abs(z + 10) > 1.6) && i % 3 === 0)
          put(batch, G.cyl(0.06, 0.08, 0.87, 8), x + q * 1.94, y + 0.435, z, brass);
      }
    }
    const len = Math.hypot(3, s - n);
    for (const q of [-1, 1]) {
      if (lit || q * x > 0)
        put(batch, G.box(0.11, 0.12, len), x + q * 1.94, 2.4, (s + n) / 2, brass, [Math.atan2(3, s - n), 0, 0]);
      else
        for (const dy of [-1, 1])
          put(
            batch,
            G.box(0.11, 0.12, len * 0.3),
            x + q * 1.94,
            2.4 + dy * 1.05,
            (s + n) / 2 - dy * (s - n) * 0.35,
            brass,
            [Math.atan2(3, s - n), 0, 0],
          );
    }
  }
  ramps.forEach((r) => flight(b, r, false));
  flight(dynamic, span, true);
  const opt = { own: { lit: glow, ice } };
  b.build(scene, opt);
  dynamic.build(stairs, opt);
  bakeLight(lamps);
  // Parquet floats on illuminated ribs. Both entrance and landing line up with
  // terrain height used by the authoritative movement check.
  const walks = sidePaths.map((pieces, i) => {
    const g = new T.Group(),
      beam = new Batch(),
      end = new T.Group(),
      guard = new Batch(),
      side = i === 0 ? -1 : 1;
    scene.add(g, end);
    for (const [a, e, n, s] of pieces) {
      const surface = new T.PlaneGeometry(e - a, s - n, 12, 12);
      surface.rotateX(-pi / 2);
      surface.translate((a + e) / 2, 0, (s + n) / 2);
      const p = surface.attributes.position;
      for (let j = 0; j < p.count; j++) p.setY(j, pathHeight(p.getX(j), p.getZ(j)));
      surface.computeVertexNormals();
      const panel = new T.Mesh(
        surface,
        new T.MeshStandardMaterial({ color: '#126368', roughness: 0.38, metalness: 0.32, side: T.DoubleSide }),
      );
      panel.receiveShadow = true;
      g.add(panel);
    }
    function edge(x, z, X, Z, lit) {
      const a = new T.Vector3(x, pathHeight(x, z), z),
        b = new T.Vector3(X, pathHeight(X, Z), Z);
      const mid = a.clone().lerp(b, 0.5),
        geo = G.box(lit ? 0.055 : 0.09, lit ? 0.045 : 0.18, a.distanceTo(b));
      geo.lookAt(b.clone().sub(a));
      put(
        beam,
        geo,
        mid.x,
        mid.y + (lit ? 0.035 : -0.06),
        mid.z,
        lit ? 'white' : brass,
        undefined,
        lit ? 'ice' : 'plain',
      );
    }
    for (const [x, z, X, Z] of [
      [3.5, -4, 3.5, -11.5],
      [6.5, -4, 6.5, -8.5],
      [3.5, -11.5, 6.5, -11.5],
      [6.5, -11.5, 14, -11.5],
      [6.5, -8.5, 14, -8.5],
    ]) {
      for (const lit of [true, false]) edge(x * side, z, X * side, Z, lit);
    }
    for (let j = 0; j < 10; j++) {
      edge(3.5 * side, -4 - j * 0.75, 6.5 * side, -4 - j * 0.75, false);
      edge((6.5 + j * 0.75) * side, -8.5, (6.5 + j * 0.75) * side, -11.5, false);
    }
    for (const h of [0.22, 0.9]) box(guard, side * 5, h, -4, 3, 0.1, 0.1, brass);
    beam.build(g, opt);
    guard.build(end, opt);
    return { g, end };
  });
  let raised = 0;
  return (dt, open, variant = 0) => {
    walks.forEach(({ g, end }, i) => {
      g.visible = variant === i || variant === 2;
      end.visible = !g.visible;
    });
    raised = open ? Math.min(1, raised + dt * 1.8) : 0;
    stairs.visible = raised > 0;
    stairs.position.y = -4 * (1 - raised) ** 3;
  };
}
