import * as T from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { Batch, G, tex } from './kit.js';

const pi = Math.PI,
  tau = pi * 2;
const brass = '#ffc876',
  ink = '#152441',
  marble = '#e9d4af',
  wine = '#833456',
  roof = '#197586';
const light = '#ffdc8a',
  mint = '#63ffef',
  violet = '#b991ff';

// Gothic two-centred arch, flattened to a plane for leading and mirrors.
function outline(w, h) {
  const r = w / 2,
    b = h - r * 1.38;
  const s = new T.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, b);
  s.bezierCurveTo(r, b + r * 0.58, r * 0.55, h - r * 0.31, 0, h);
  s.bezierCurveTo(-r * 0.55, h - r * 0.31, -r, b + r * 0.58, -r, b);
  s.closePath();
  return s;
}
function atelier(scene, x, y, z, a = 0) {
  const g = new T.Group();
  scene.add(g);
  g.position.set(x, y, z);
  g.rotation.y = a;
  const b = new Batch();
  const put = (geo, at, color, rot = [0, 0, 0], key = 'body') => b.add(key, geo, { at, color, rot });
  const block = (x, y, z, w, h, d, c, k) => put(G.box(w, h, d), [x, y, z], c, undefined, k);
  const line = (points, r, c, k) =>
    put(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.max(2, points.length * 2),
        r,
        5,
        false,
      ),
      [0, 0, 0],
      c,
      undefined,
      k,
    );
  const orb = (x, y, z, r, c, k) => put(new T.OctahedronGeometry(r), [x, y, z], c, undefined, k);
  const ring = (x, y, z, r, t, c, k) => put(G.torus(r, t, 48), [x, y, z], c, undefined, k);
  function arch(x, y, z, w, h, r = 0.066, c = brass, k) {
    const pts = outline(w, h).getPoints(8);
    const path = new T.CurvePath();
    for (let i = 1; i < pts.length; i++)
      path.add(
        new T.LineCurve3(new T.Vector3(pts[i - 1].x, pts[i - 1].y, 0), new T.Vector3(pts[i].x, pts[i].y, 0)),
      );
    put(new T.TubeGeometry(path, 56, r, 6, false), [x, y, z], c, undefined, k);
  }
  function pane(x, y, z, w, h, c) {
    put(new T.ShapeGeometry(outline(w, h), 8), [x, y, z], c, undefined, 'lit');
    arch(x, y, z + 0.02, w, h, 0.044, brass);
    for (const side of [-1, 1])
      arch(x + side * w * 0.228, y + 0.03, z + 0.048, w * 0.435, h - w * 0.43, 0.025, ink);
    ring(x, y + h - w * 0.37, z + 0.046, w * 0.1, 0.022, ink);
    block(x, y + h / 2, z + 0.035, 0.04, h, 0.042, ink);
    block(x, y + h * 0.38, z + 0.035, w, 0.046, 0.04, ink);
  }
  function column(x, z, h, r = 0.21) {
    put(G.cyl(r * 0.8, r, h, 12), [x, h / 2, z], marble);
    for (const [y, s] of [
      [0.17, 1.55],
      [0.36, 1.16],
      [h - 0.5, 1.1],
      [h - 0.28, 1.38],
      [h - 0.1, 1.75],
    ]) {
      put(G.cyl(r * s, r * s, 0.145, 10), [x, y, z], brass);
    }
    for (const s of [-1, 1]) block(x + s * r * 0.6, h * 0.5, z + r * 0.64, 0.023, h - 0.85, 0.03, brass);
  }
  function pinnacle(x, y, z, h, r, c) {
    const profile = [
      [0, 1],
      [0.1, 1.06],
      [0.17, 0.74],
      [0.46, 0.38],
      [0.82, 0.11],
      [1, 0.01],
    ];
    put(
      new T.LatheGeometry(
        profile.map(([f, d]) => new T.Vector2(d * r, f * h)),
        10,
      ),
      [x, y, z],
      c,
    );
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      line(
        profile.map(([f, d]) => [x + Math.cos(a) * r * d * 1.02, y + h * f, z + Math.sin(a) * r * d * 1.02]),
        0.024,
        brass,
      );
    }
    put(G.cyl(0.027, 0.027, 0.54, 6), [x, y + h + 0.18, z], brass);
    orb(x, y + h + 0.29, z, 0.12, light, 'lit');
  }
  function finish() {
    const body = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.19,
      emissive: '#10112a',
      emissiveIntensity: 0.45,
    });
    const lit = new T.MeshBasicMaterial({
      vertexColors: true,
      color: new T.Color(2.2, 1.68, 1.5),
      side: T.DoubleSide,
    });
    b.build(g, { cast: false, own: { body, lit } });
  }
  return { g, put, block, line, orb, ring, arch, pane, column, pinnacle, finish };
}

function palace(scene, ticks) {
  const { g, put, block, line, orb, ring, arch, pane, column, pinnacle, finish } = atelier(scene, 0, 3, -24.67);
  const dentil = (x, y, z, s, c) => put(G.box(s, s, 0.12), [x, y, z], c, [0, 0, pi / 4]);
  // Keep the south-to-north escape axis open beneath the rose window.
  for (const s of [-1, 1]) {
    block(s * 4.92, 4, -0.37, 6.04, 8, 0.77, ink);
    for (const h of [0.28, 0.58, 4.32, 4.56, 7.86, 8.1]) {
      block(s * 4.92, h, 0.05, 6.04, 0.12, 0.21, brass);
    }
    for (let j = 0; j < 12; j++) dentil(s * (2.2 + j * 0.47), 7.62, 0.085, 0.22, j % 2 ? marble : light);
    for (let j = 0; j < 4; j++)
      pane(s * (3.05 + j * 1.1), 4.82, 0.085, 0.82, 2.56, [violet, light, mint, light][j]);
    for (const u of [2.17, 5.83, 7.6]) column(s * u, 0.23, 4.35, 0.17);
    for (const u of [2.55, 6.13]) column(s * u, 0.18, 7.96, 0.135);
    arch(s * 4, 0.55, 0.11, 3.03, 3.76, 0.105, marble);
    arch(s * 4, 0.68, 0.14, 2.77, 3.46, 0.045, brass);
    for (let j = 0; j < 4; j++) pinnacle(s * (3.32 + j * 0.93), 8.2, 0, 1.12 + (j % 2) * 0.64, 0.28, roof);
    // Bell towers built in stepped tiers, warm lancets beneath fluted roofs.
    for (const [u, height, r] of [
      [7.22, 10.45, 0.98],
      [5.9, 9.35, 0.52],
      [2.34, 11.24, 0.57],
    ]) {
      const x = u * s;
      put(G.cyl(r, r * 1.08, height, 8), [x, height / 2, -0.83], ink);
      for (const v of [8.18, height - 2.27, height - 0.2, height])
        put(G.cyl(r * 1.15, r * 1.15, 0.15, 8), [x, v, -0.83], brass);
      pane(x, height - 2.07, r - 0.73, r * 0.84, 1.65, light);
      pinnacle(x, height, -0.83, u === 7.22 ? 4.02 : 2.66, r * 1.26, roof);
    }
  }
  block(0, 7.58, -0.48, 4.34, 5.58, 0.91, ink);
  block(0, 9.64, -0.67, 5.84, 1.58, 1.34, ink);
  arch(0, 0.01, 0.26, 4.2, 6.75, 0.15, brass);
  arch(0, 0.02, 0.29, 4.52, 6.98, 0.06, marble);
  for (const s of [-1, 1]) {
    line(
      [
        [s * 2.91, 9.5, 0.29],
        [s * 2.36, 10.69, 0.29],
        [0, 12.28, 0.29],
      ],
      0.112,
      brass,
    );
    line(
      [
        [s * 2.91, 9.26, 0.27],
        [s * 2.36, 10.46, 0.27],
        [0, 12.04, 0.27],
      ],
      0.05,
      light,
      'lit',
    );
  }
  // Filigree clock and planetary dial.
  const y = 8.36;
  put(G.cyl(2, 2, 0.15, 64), [0, y, 0.27], '#10162d', [pi / 2, 0, 0]);
  for (const r of [0.4, 0.91, 1.54, 1.88, 2.03]) ring(0, y, 0.39, r, r === 2.03 ? 0.072 : 0.03, brass);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      c = Math.cos(a),
      s = Math.sin(a);
    if (i % 2 === 0) {
      ring(c * 1.19, y + s * 1.19, 0.42, 0.32, 0.032, i % 4 ? light : mint, 'lit');
      orb(c * 1.19, y + s * 1.19, 0.45, 0.155, i % 4 ? wine : roof);
    }
    orb(c * 1.7, y + s * 1.7, 0.42, i % 2 ? 0.052 : 0.112, i % 2 ? brass : light, i % 2 ? 'body' : 'lit');
  }
  put(new T.SphereGeometry(0.295, 16, 12), [0, y, 0.41], light, undefined, 'lit');
  const arm = new T.Group();
  g.add(arm);
  arm.position.set(0, y, 0.65);
  for (const half of [-1, 1]) {
    const hand = new T.Mesh(G.cone(0.105, 1.42, 5), new T.MeshBasicMaterial({ color: '#ffde9b' }));
    hand.position.y = 0.72 * half;
    hand.rotation.z = half < 0 ? pi : 0;
    arm.add(hand);
  }
  ticks.push((t) => (arm.rotation.z = -t * 0.135));
  // Venetian onion cupola with gilded ribs.
  const profile = [
    [0, 2.66],
    [0.32, 2.89],
    [0.47, 2.75],
    [1.14, 2.96],
    [2.2, 2.44],
    [3.02, 1.41],
    [3.54, 0.58],
    [4.28, 0.12],
  ];
  put(
    new T.LatheGeometry(
      profile.map(([h, r]) => new T.Vector2(r, h)),
      32,
    ),
    [0, 10.48, -2.5],
    roof,
  );
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    line(
      profile.map(([h, r]) => [Math.cos(a) * r * 1.012, 10.48 + h, -2.5 + Math.sin(a) * r * 1.012]),
      0.05,
      brass,
    );
  }
  pinnacle(0, 14.65, -2.5, 2.52, 0.41, brass);
  ring(0, 16.31, -2.5, 0.71, 0.042, light, 'lit');
  // Two framed allegories in the painted recesses.
  for (const side of [-1, 1]) {
    const map = tex(384, (c, w, h) => art(c, w, h, side), 512);
    const artPanel = new T.Mesh(new T.PlaneGeometry(2.24, 2.77), new T.MeshBasicMaterial({ map }));
    artPanel.position.set(side * 4, 2.05, 0.22);
    g.add(artPanel);
    for (const s of [-1, 1]) {
      block(side * 4 + s * 1.17, 2.05, 0.24, 0.09, 2.94, 0.11, brass);
      block(side * 4, 2.05 + s * 1.43, 0.24, 2.42, 0.09, 0.11, brass);
    }
  }
  finish();
}

function art(c, w, h, side) {
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#121733');
  grad.addColorStop(1, side < 0 ? '#af4872' : '#0f9588');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h * 0.44);
  c.strokeStyle = '#edbf74';
  c.fillStyle = '#edbf74';
  c.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    c.rotate(tau / 48);
    c.beginPath();
    c.moveTo(0, -115);
    c.lineTo(0, i % 2 ? -177 : -151);
    c.stroke();
  }
  for (const r of [90, 105, 112, 186]) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, 83, 0, tau);
  c.fill();
  if (side < 0) {
    c.fillStyle = '#2c1837';
    c.beginPath();
    c.arc(30, -15, 72, 0, tau);
    c.fill();
  }
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#955274', '#563061', '#312347', '#111624'][i];
    c.beginPath();
    c.moveTo(-200, 300);
    for (let j = 0; j <= 20; j++)
      c.lineTo(-200 + j * 20, 85 + i * 44 + Math.sin(j * 4.5 + i) * 26 + Math.cos(j * 0.45) * 44);
    c.lineTo(200, 300);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = '#dfab64';
  c.strokeRect(-180, -212, 360, 484);
}

function library(scene, ticks) {
  const { g, block, column, pane, arch, pinnacle, finish } = atelier(scene, -21.8, 0, 0, pi / 2);
  block(0, 4, -0.63, 12, 8, 0.65, '#371e30');
  let seed = 521;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const covers = [wine, roof, '#8e4e32', '#533450', '#315572', '#2a403f', '#b87043', '#745447'];
  for (const s of [-1, 1]) {
    for (const u of [2.08, 3.97, 5.86]) column(s * u, 0.24, 8, 0.158);
    for (const u of [3, 4.92]) {
      const x = s * u;
      arch(x, 0, 0.165, 1.82, 8, 0.061);
      pane(x, 6.06, 0.035, 1.64, 1.79, light);
      for (let i = 0; i < 8; i++) {
        block(x, 0.24 + i * 0.72, 0.026, 1.8, 0.073, 0.42, brass);
        let k = -0.77;
        while (k < 0.66) {
          const w = 0.095 + random() * 0.119,
            h = 0.36 + random() * 0.263,
            px = x + k + w / 2;
          block(
            px,
            0.28 + i * 0.72 + h * 0.5,
            0.013,
            w - 0.009,
            h,
            0.276,
            covers[Math.floor(random() * covers.length)],
          );
          block(px, 0.3 + i * 0.72 + h * 0.75, 0.155, w * 0.9, 0.025, 0.015, brass);
          k += w;
        }
      }
      block(x, 5.96, 0.055, 1.8, 0.1, 0.45, brass);
    }
    for (const u of [5.82, 2.12]) pinnacle(s * u, 8, 0, 2, 0.38, roof);
  }
  for (const y of [0, 8]) block(0, y, -0.08, 12, 0.18, 0.6, brass);
  arch(0, 0.93, 0.03, 3.85, 8.22, 0.13, brass);
  for (let i = -1; i <= 1; i++)
    pane(i * 1.11, 1.25, -0.13, 1.02, i === 0 ? 6.82 : 5.63, i === 0 ? light : mint);
  block(0, 0.53, 0.07, 3.3, 1.06, 0.56, '#623628');
  block(0, 1.08, 0.11, 3.54, 0.1, 0.64, brass);
  for (let i = -1; i <= 1; i++) {
    block(i, 0.56, 0.357, 0.89, 0.73, 0.05, ink);
    block(i, 0.8, 0.407, 0.16, 0.07, 0.08, brass);
  }
  // Floating folios tumble along a shallow helix in front of the stained glass.
  const codex = new Batch();
  for (const s of [-1, 1]) {
    for (const j of [-1, 0, 1]) {
      codex.add('plain', G.box(0.37, j ? 0.015 : 0.075, 0.49), {
        at: [s * 0.165, 0.09 + j * 0.051, 0],
        rot: [0, 0, s * 0.5],
        color: j ? wine : marble,
      });
    }
  }
  const original = codex.build(new T.Group(), { cast: false });
  for (let i = 0; i < 9; i++) {
    const book = original.clone();
    g.add(book);
    ticks.push((t) => {
      const a = i * 2.4 + t * 0.48;
      book.position.set(
        Math.cos(a) * (i * 0.16 + 1.08),
        2.36 + i * 0.49 + 0.34 * Math.sin(a * 2),
        1.8 + Math.sin(a) * 1.2,
      );
      book.rotation.set(0.66 + 0.24 * Math.cos(a), a * 0.7, 0.33 * Math.sin(a * 0.5));
    });
  }
  finish();
}

function mirror(scene, ticks) {
  const { g, block, column, pinnacle, arch, pane, orb, ring, finish } = atelier(scene, 21.8, 0, 0, -pi / 2);
  block(0, 3.3, -0.54, 11.77, 6.6, 0.65, ink);
  arch(0, 0.18, -0.17, 7.48, 8.44, 0.16, brass);
  arch(0, 0.09, -0.17, 7.83, 8.89, 0.092, marble);
  for (const s of [-1, 1]) {
    for (const x of [3.93, 5.72]) {
      column(x * s, 0.2, 7.04, 0.17);
      pinnacle(x * s, 7, 0.02, x < 5 ? 3 : 1.75, 0.45, roof);
    }
    pane(4.8 * s, 0.74, -0.12, 1.21, 5.74, violet);
    for (let j = 0; j < 7; j++) orb(s * 3.68, 0.43 + j * 0.47, 0.005, 0.076, mint, 'lit');
  }
  const glass = new Reflector(new T.ShapeGeometry(outline(7.38, 8.32), 14), {
    textureWidth: 640,
    textureHeight: 640,
    color: 0xa999ce,
    multisample: 0,
    clipBias: 0.002,
  });
  glass.position.set(0, 0.21, -0.13);
  g.add(glass);
  const halo = new T.Group();
  g.add(halo);
  halo.position.set(0, 6.14, 0.21);
  ring(0, 6.14, 0.14, 1.08, 0.027, brass);
  ring(0, 6.14, 0.14, 0.98, 0.018, mint, 'lit');
  const gem = new T.Mesh(new T.OctahedronGeometry(0.12), new T.MeshBasicMaterial({ color: '#ffdda0' }));
  for (let i = 0; i < 12; i++) {
    const star = gem.clone(),
      a = (i * tau) / 12;
    star.position.set(0.84 * Math.cos(a), 0.84 * Math.sin(a), 0);
    halo.add(star);
  }
  ticks.push((t) => (halo.rotation.z = t * 0.23));
  finish();
}

export function buildPavilions(scene) {
  const ticks = [];
  palace(scene, ticks);
  library(scene, ticks);
  mirror(scene, ticks);
  return (t) => {
    for (const animate of ticks) animate(t);
  };
}
