import * as THREE from 'three';
import { Batch, G, tex } from './kit.js';
import { deckHeight } from './rules.js';

const tau = Math.PI * 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = THREE.MathUtils.clamp;

// Every route ends inside the painted lure. The impostor is rendered only for
// its target, has no authority over collisions, and leaves no contact shadow.
function lurePath([x, , z]) {
  const s = x < 0 ? -1 : 1;
  const stairs = [
    [16 * s, -18.4],
    [16 * s, -14],
    [16 * s, -6],
    [16 * s, 0.2],
  ];
  const crossing = [
    [10 * s, 0],
    [5.3 * s, 0],
  ];
  let path;
  if (z < -14) {
    path = [[s * -5.5, -20], [0, -19], [s * 7.5, -18.5], ...stairs, ...crossing];
  } else if (z < -5 && Math.abs(x) > 10) {
    path = [...stairs, ...crossing];
  } else if (z < -4) {
    path = [
      [0, -13.6],
      [0, -4.3],
      [-1.9, -2.4],
    ];
  } else if (Math.abs(x) > 8) {
    path = [[s * 19, -3.8], [s * 16.5, 1.6], ...crossing];
  } else {
    path =
      x < 0
        ? [
            [5.5, 4.1],
            [1.2, 3.9],
            [-2, 2.4],
          ]
        : [
            [-5.8, 4.2],
            [-2.5, 3.8],
            [-1.7, 1.5],
          ];
  }
  if (path.at(-1)[0] > 0) path.push([2.4, -1.6], [-2, -2.35]);
  path.push([-4.94, -2.33]);
  return path;
}
export function counterfeit() {
  let previous = null,
    path = null,
    distance = 0,
    life = 0;
  return (effect, players, pos, dt) => {
    const caster = effect?.kind === 'double' ? players.find((p) => p.id === effect.id) : null;
    if (!caster) {
      previous = null;
      return null;
    }
    if (previous !== caster.id || effect.left > life + 0.35) {
      path = lurePath(pos);
      previous = caster.id;
      distance = 0;
    }
    life = effect.left;
    distance += dt * 5.9;
    let [x, z] = path[0];
    while (path.length > 1) {
      const [a, b] = path[1];
      const len = Math.hypot(a - x, b - z);
      if (distance < len) {
        const f = distance / len;
        x += (a - x) * f;
        z += (b - z) * f;
        break;
      }
      distance -= len;
      path.shift();
      [x, z] = path[0];
    }
    // Linger beside the painted door long enough to sell the bluff, then vanish.
    if (path.length === 1 && distance > 12) {
      if (distance > 27) {
        path = lurePath(pos);
        distance = 0;
      }
      return null;
    }
    return {
      ...caster,
      id: 'apparition:' + caster.id,
      p: [x, deckHeight(x, z, true) ?? 0, z],
      yaw: 0.35,
      impostor: true,
    };
  };
}

// Reflect only the opaque architecture. Sharing buffer geometry avoids copying the
// islands or recursively drawing the mirror from inside its own reflection.
export function upperWorld(scene, pavilions) {
  const root = new THREE.Group();
  scene.add(root);
  root.visible = false;
  const shadow = new THREE.MeshStandardMaterial({
    color: '#879ab7',
    vertexColors: true,
    metalness: 0.32,
    roughness: 0.48,
    emissive: '#211337',
    side: THREE.DoubleSide,
  });
  const ether = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.6, 1.85, 2.35),
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  for (const original of pavilions) {
    if (Math.abs(original.position.x) < 16) continue;
    const copy = new THREE.Group();
    copy.position.copy(original.position);
    copy.rotation.copy(original.rotation);
    for (const source of original.children) {
      if (source.isMesh && source.geometry.attributes.color && !source.isReflector) {
        copy.add(new THREE.Mesh(source.geometry, source.material.isMeshBasicMaterial ? ether : shadow));
      }
    }
    root.add(copy);
  }
  const b = new Batch();
  const put = (geo, at, color, rot = [0, 0, 0], k = 'dark') => b.add(k, geo, { at, color, rot });
  // The two hanging terraces share a single impossible staircase. Its steps
  // emerge through a ring and double back above it like the teeth of a gear.
  for (const s of [-1, 1]) {
    put(G.box(12, 0.74, 12), [16 * s, -0.4, 0], '#4e5984');
    for (const z of [-5.93, 5.93]) {
      for (let i = 0; i < 13; i++) put(G.cyl(0.11, 0.16, 1, 7), [(10 + i) * s, 0.5, z], '#e4c38f');
      put(G.box(12, 0.13, 0.145), [16 * s, 1, z], '#ecc883');
      put(G.box(12, 0.12, 0.08), [16 * s, -0.07, z], '#d4efff', undefined, 'lit');
    }
    for (let j = 0; j < 21; j++) {
      const x = (9.7 - j * 0.47) * s,
        y = j * 0.305;
      put(G.box(0.51, 0.22, 2.3), [x, y, -1.2 * s], '#aaa1b9');
      put(G.box(0.51, 0.04, 2.33), [x, y + 0.12, -1.2 * s], '#d3f6fd', undefined, 'lit');
      if (j % 4 === 0) {
        put(G.cyl(0.05, 0.085, 1.1, 8), [x, y + 0.56, -2.2 * s], '#ced5de');
        put(new THREE.OctahedronGeometry(0.15), [x, y + 1.16, -2.2 * s], '#ffeaa1', undefined, 'lit');
      }
    }
  }
  for (const [y, r] of [
    [0.1, 13.3],
    [0.3, 13.65],
    [6.22, 3.42],
  ]) {
    put(G.torus(r, 0.069, 80), [0, y, 0], '#ffde9c', [Math.PI / 2, 0, 0], 'lit');
  }
  b.build(root, { cast: false, own: { dark: shadow, lit: ether } });
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.072), ether.clone(), 90);
  sparks.material.vertexColors = false;
  root.add(sparks);
  const m = new THREE.Matrix4();
  let previous = null,
    elapsed = 0,
    left = 0;
  return (effect, p, dt) => {
    if (effect?.kind !== 'turn') {
      root.visible = false;
      previous = null;
      return false;
    }
    if (effect.id !== previous || effect.left > left + 0.35) {
      previous = effect.id;
      elapsed = 0;
      // Keep the overhead island in the forward sightline, not bound to the camera.
      root.position.set(0, 17, p[2] < -8 ? -15 : -4.9);
    }
    root.visible = true;
    left = effect.left;
    elapsed += dt;
    const rise = clamp(Math.min(elapsed, Math.max(0, left)) / 1.1, 0, 1);
    const swing = THREE.MathUtils.smoothstep(elapsed, 0, 2.7);
    root.position.y = reduce ? 17 : 15.1 + 8 * (1 - rise) ** 2 + Math.sin(elapsed * 1.7) * 0.38;
    root.rotation.x = Math.PI;
    root.rotation.y = reduce ? Math.PI : Math.PI * swing + 0.13 * Math.sin(elapsed * 1.2);
    for (let i = 0; i < sparks.count; i++) {
      const a = i * 2.39996,
        r = 7 + (i % 12);
      const u = (i * 0.63 + (reduce ? 0 : elapsed * 0.18)) % 1;
      const size = Math.sin(Math.PI * u);
      sparks.setMatrixAt(
        i,
        m.makeScale(size, size * 2.4, size).setPosition(Math.cos(a) * r, 15 * (1 - u), Math.sin(a) * r),
      );
    }
    sparks.instanceMatrix.needsUpdate = true;
    return true;
  };
}

// Neutral mosaic closes the old central doorway, preventing a third, nonfunctional exit.
export function mosaic(scene) {
  const map = tex(
    480,
    (c, w, h) => {
      c.fillStyle = '#12142f';
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h * 0.51);
      for (let i = 0; i < 32; i++) {
        c.rotate(tau / 32);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-54, -480);
        c.lineTo(54, -480);
        c.closePath();
        c.fillStyle = ['#22486c', '#432d62', '#164450', '#30365d'][i % 4];
        c.fill();
        c.strokeStyle = '#13172c';
        c.lineWidth = 6;
        c.stroke();
      }
      c.lineWidth = 4;
      c.strokeStyle = '#f2c578';
      for (const r of [82, 122, 137, 196, 210, 315, 329]) {
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.stroke();
      }
      for (let j = 0; j < 16; j++) {
        c.rotate(tau / 16);
        c.fillStyle = j % 2 ? '#ffc765' : '#a0e3dc';
        c.beginPath();
        c.moveTo(0, 126);
        c.lineTo(15, 170);
        c.lineTo(0, 197);
        c.lineTo(-15, 170);
        c.fill();
      }
      c.fillStyle = '#f8d08d';
      c.beginPath();
      c.arc(0, 0, 74, 0, tau);
      c.fill();
      c.fillStyle = '#17203d';
      c.beginPath();
      c.arc(-24, -9, 65, 0, tau);
      c.fill();
      c.strokeStyle = '#a0784c';
      c.lineWidth = 13;
      c.strokeRect(-w * 0.49, -h * 0.5, w * 0.98, h * 0.98);
    },
    700,
  );
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 4.9), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(0, 5.45, -24.72);
  scene.add(screen);
}

export function gildedGate(scene, doorway, plaque, fake) {
  const { root, mat } = doorway(scene, 0, -23, 0, fake);
  root.position.y = 3;
  root.scale.setScalar(1.21);
  const label = plaque(scene, 'Escape', 0, 7.95, -23);
  const glow = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.4, 1.92, 1.82),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const rim = new THREE.Mesh(G.torus(1.03, 0.018, 42), glow);
  rim.rotation.x = -Math.PI * 0.5;
  rim.position.y = 0.06;
  root.add(rim);
  const glints = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.039), glow, 42);
  const m = new THREE.Matrix4();
  root.add(glints);
  glints.frustumCulled = false;
  if (!fake) {
    // A real foreground shadow stretches onto the tiled terrace toward the player.
    const shadow = tex(256, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#060416f5');
      grad.addColorStop(0.8, '#080423a0');
      grad.addColorStop(1, '#08042300');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(24, 0);
      c.lineTo(w - 24, 0);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fill();
    });
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 2.42),
      new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0, 0.045, 1.13);
    root.add(shade);
  }
  return (x, visible, t, camera) => {
    root.visible = label.visible = visible;
    if (!visible) return;
    root.position.x = label.position.x = x;
    const size = clamp(camera.position.distanceTo(label.position) * 0.195, 1.4, 4.3);
    label.scale.set(size, 0.215 * size, 1);
    mat.uniforms.brightness.value = 1;
    for (let i = 0; i < glints.count; i++) {
      const a = i * 2.39996 + t * 0.41,
        u = (i * 0.316 + t * 0.35) % 1;
      const k = Math.sin(Math.PI * u);
      glints.setMatrixAt(
        i,
        m.makeScale(k, 2 * k, k).setPosition(Math.sin(a) * 1.2, 0.08 + 3.7 * u, Math.cos(a) * 0.59),
      );
    }
    glints.instanceMatrix.needsUpdate = true;
  };
}
