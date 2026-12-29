// The house plan and the rules of sight, shared by server and players. Metres; y is up; north is -z.
export const LV = [0, 4.5, 9, 13.5], ROOF = 19.5, H = 11, IN = 7.5;
export const RULE = {
  night: 360, nights: 3, eye: 10, miss: 2.5, pieces: 10, paint: 9, mirror: 9, warn: 1, gone: 5, fly: 0.7,
  shove: 2.5, reach: 2.3, stun: 0.9, splat: 1.4, climb: 2, take: 1.9, win: [3, 3, 5], fooled: 3, wrong: 2, rope: 120, twists: 2, dark: 14, door: 12, trick: 22,
  walk: 6.6, carry: 6.1,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const boxes = [], traps = [];
const B = (x0, x1, y0, y1, z0, z1, mat, o) => boxes.push({ x0, x1, y0, y1, z0, z1, mat, ...o }) - 1;
// side k: 0 north, 1 east, 2 south, 3 west. Drawn for the north side, then turned.
export const turn = (k, x, z) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, z]; };
const S = (k, x0, x1, y0, y1, z0, z1, mat, o) => { const a = turn(k, x0, z0), b = turn(k, x1, z1); return B(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[1], b[1]), Math.max(a[1], b[1]), mat, o); };

// Wall along u with door holes [u0,u1,y0,y1]
function wall(axis, f0, f1, u0, u1, y0, y1, holes, mat) {
  const cut = [...new Set([u0, u1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cut.length; i++) {
    const a = cut[i], b = cut[i + 1]; let y = y0;
    for (const h of [...holes.filter((q) => q[0] <= a && q[1] >= b).sort((p, q) => p[2] - q[2]), [0, 0, y1, y1]]) {
      if (h[2] - y > 0.01) axis === 'x' ? B(a, b, y, h[2], f0, f1, mat, { wall: 1 }) : B(f0, f1, y, h[2], a, b, mat, { wall: 1 });
      y = h[3];
    }
  }
}

// ---- grand hall ----
B(-H, H, -0.5, 0, -H, H, 'marble');
wall('x', -H - 0.5, -H, -H - 0.5, H + 0.5, 0, ROOF, [], 'hall');
wall('x', H, H + 0.5, -H - 0.5, H + 0.5, 0, ROOF, [[-1.5, 1.5, 0, 3.2]], 'hall');
wall('z', H, H + 0.5, -H, H, 0, ROOF, [[1, 4, 0, 3.2], [-9.2, -7, 9, 11.8]], 'hall');
wall('z', -H - 0.5, -H, -H, H, 0, ROOF, [[-1.5, 1.5, 0, 3.2], [-6, -4, 4.5, 7.3], [5, 7, 9, 11.8]], 'hall');
export const rails = [];
for (let l = 1; l < 4; l++) for (let k = 0; k < 4; k++) {
  const y = LV[l], slab = (a, b, o) => S(k, a, b, y - 0.35, y, -H, -IN, 'gallery', o);
  slab(-H, -1.6); slab(1.6, IN);
  traps.push({ id: `b${l}${k}`, boxes: [slab(-1.6, 1.6, { trap: 1 })] });
  const gaps = [];
  if (k === l && l < 3) gaps.push([-6.9, -5.7]);
  if (k === l - 1) gaps.push([2.3, 3.5]);
  if (l === 3 && k % 2) gaps.push([-1.05, 1.05]);
  let a = -IN; for (const g of [...gaps, [IN, IN]]) { if (g[0] - a > 0.05) { rails.push({ k, y, a, b: g[0] }); S(k, a, g[0], y, y + 0.95, -IN - 0.02, -IN + 0.12, 'none', { rail: 1 }); } a = g[1]; }
}
for (let k = 0; k < 3; k++) { // open stairs hugging the balconies
  const y = LV[k], rise = 4.5 / 13, ids = [];
  if (k) S(k, -6.9, -5.7, y - 0.3, y, -IN, -5.8, 'step');
  for (let i = 0; i < 12; i++) { const q = S(k, -5.7 + i * 8 / 12, -5.7 + (i + 1) * 8 / 12, y + rise * (i + 1) - 0.3, y + rise * (i + 1), -IN + 0.12, -5.8, 'step', i > 3 && i < 8 ? { trap: 1 } : {}); if (i > 3 && i < 8) ids.push(q); }
  S(k, 2.3, 3.5, y + 4.2, y + 4.5, -IN, -5.8, 'step');
  traps.push({ id: `s${k}`, boxes: ids });
}
for (let k = 0; k < 4; k++) for (const [u, w] of [[-IN, 0.42], [-4.4, 0.3], [4.4, 0.3]]) S(k, u - w, u + w, 0, ROOF - 0.6, -IN - w, -IN + w, 'column', { col: 1 });
B(-1.9, 1.9, 13.15, 13.5, -1.9, 1.9, 'chandelier');

// ---- library, west ----
B(-26, -H, -0.5, 0, -8, 8, 'parquet');
wall('z', -26.5, -26, -8.5, 8.5, 0, 13, [], 'library');
wall('x', -8.5, -8, -26, -H - 0.5, 0, 13, [], 'library'); wall('x', 8, 8.5, -26, -H - 0.5, 0, 13, [], 'library');
B(-26.5, -H - 0.5, 13, 13.4, -8.5, 8.5, 'ceiling', { roof: 1 });
B(-14.3, -H, 4.15, 4.5, -8, 3, 'gallery');
B(-14.36, -14.22, 4.5, 5.45, -8, 3, 'none', { rail: 1 }); B(-14.3, -11.5, 4.5, 5.45, 2.92, 3.06, 'none', { rail: 1 });
rails.push({ line: [-14.29, -8, -14.29, 3], y: 4.5 }, { line: [-14.29, 3, -11.5, 3], y: 4.5 });
export const shelves = [[-24.6, -20.2, -7.9, -7.2], [-19.4, -15, -7.9, -7.2], [-25.9, -25.2, -6.6, -2.4], [-25.9, -25.2, -1.6, 2.6]];
for (const [a, b, c, d] of shelves) B(a, b, 0, 4.2, c, d, 'none', { shelf: 1 });
B(-20.6, -17.4, 0, 0.85, -1.2, 0.4, 'none', { desk: 1 });

// ---- gallery, east, with a passage hidden behind its paintings ----
export const PAINT = [14.4, 18.8, 23.2];
B(H, 26, -0.5, 0, -9.2, 9, 'parquet');
wall('z', 26, 26.5, -9.7, 9.5, 0, 12.4, [[1.2, 3.4, 0, 2.8]], 'red'); wall('x', 9, 9.5, H + 0.5, 26, 0, 6.5, [], 'red');
wall('x', -9.7, -9.2, H + 0.5, 26, 0, 12.4, [], 'secret');
wall('x', -4.4, -4, H + 0.5, 26, 0, 6.5, PAINT.map((x) => [x - 1.1, x + 1.1, 0, 2.8]), 'red');
wall('x', -6.9, -6.6, H + 0.5, 26, 0, 12.4, [[24.2, 26, 0, 3.2]], 'secret');
B(H + 0.5, 26.5, 6.5, 6.9, -4.4, 9.5, 'ceiling', { roof: 1 }); B(H + 0.5, 26, 3.2, 3.5, -6.6, -4.4, 'ceiling', { roof: 1 }); B(H + 0.5, 26.5, 12.4, 12.8, -9.7, -6.6, 'ceiling', { roof: 1 });
for (let i = 0; i < 16; i++) B(24.2 - (i + 1) * 0.725, 24.2 - i * 0.725, 0, (i + 1) * 9 / 16, -9.2, -6.9, 'step');
B(H, 12.6, 8.6, 9, -9.2, -6.9, 'step');
B(17.2, 20.4, 0, 0.5, 3.6, 4.6, 'none', { bench: 1 });

// ---- mirror room, south ----
export const MIRROR = { z: 22.9, x0: -5.4, x1: 5.4, y0: 0.4, y1: 4.4 };
export const MDOOR = [{ x: -7, z: 14.6, s: 1 }, { x: -7, z: 19.2, s: 1 }, { x: 7, z: 17, s: -1 }];
export const ARRIVE = [4.2, LV[3], 9.9];
B(-7, 7, -0.5, 0, H, 23, 'mirrorfloor');
wall('z', -7.5, -7, H + 0.5, 23.5, 0, 5, [], 'violet'); wall('z', 7, 7.5, H + 0.5, 23.5, 0, 5, [[18.6, 20, 0, 2.6]], 'violet'); wall('x', 23, 23.5, -7, 7, 0, 5, [], 'violet');
B(-7.5, 7.5, 5, 5.4, H + 0.5, 23.5, 'ceiling', { roof: 1 });

// ---- places that hide a clue, and two ways to fool people ----
// Library: the key is as big as it looks. It opens the giant safe on the west wall.
export const PLATE = [-25.95, 2, 5.3], KEYAT = [[-19.4, 0.85, 0], [-13, 4.5, 0.4], [-16.6, 0, -6.2]], KEYSIZE = 0.55;
export const KEYMIN = 1.9, keyFits = (p, s) => s >= KEYMIN && s <= 3.9 && p[0] < -24 && Math.abs(p[1] - PLATE[1]) < 1.3 && Math.abs(p[2] - PLATE[2]) < 1.5;
export const inLibrary = (p) => p[0] < -11.2 && p[0] > -26.1 && Math.abs(p[2]) < 8.1;
// Gallery: a corridor that repeats every 4 m unless you walk it without looking ahead.
export const LOOP = { z0: 1, z1: 3.6, from: 40, step: 4, end: 48, x1: 52, wheel: [51.7, 1.35, 2.3] };
// kind 0: walk it backwards. kind 1: watch the floor.
export const looping = (p, f, kind = 0) => p[2] > LOOP.z0 && p[2] < LOOP.z1 && p[0] > LOOP.from && p[0] < LOOP.end && (kind ? f[1] > -0.5 : f[0] > -0.15);
B(26, LOOP.x1, -0.5, 0, LOOP.z0, LOOP.z1, 'loopfloor'); wall('x', LOOP.z0 - 0.5, LOOP.z0, 26.5, LOOP.x1, 0, 3.2, [], 'loopwall'); wall('x', LOOP.z1, LOOP.z1 + 0.5, 26.5, LOOP.x1, 0, 3.2, [], 'loopwall'); wall('z', LOOP.x1, LOOP.x1 + 0.5, LOOP.z0 - 0.5, LOOP.z1 + 0.5, 0, 3.2, [], 'loopwall'); B(26.5, LOOP.x1 + 0.5, 3.2, 3.6, LOOP.z0 - 0.5, LOOP.z1 + 0.5, 'ceiling', { roof: 1 });
// Mirror room: in the mirror, five busts all stare at a message that isn't in the room.
export const BUSTS = [-4, -2, 0, 2, 4].map((x) => [x, 0, 18.9]);
for (const [x, , z] of BUSTS) B(x - 0.24, x + 0.24, 0, 1.6, z - 0.24, z + 0.24, 'none', { prop: 1 });
// The false room: a 24 m hall squeezed into 6 m, so it looks right only from the doorway.
export const GIANT = { eye: [5.4, 1.9, 19.3], near: 2.1, c: 0.12, len: 26, half: 3, h: 7, x1: 13.3 };
GIANT.k = (d) => (1 + GIANT.c * GIANT.near) / (1 + GIANT.c * d);
GIANT.kAt = (x) => { const d = x - GIANT.eye[0], n = 1 + GIANT.c * GIANT.near; return GIANT.k(d / (n - GIANT.c * d)); };
GIANT.floor = (x) => GIANT.eye[1] * (1 - GIANT.kAt(x));
GIANT.warp = (x, y, z) => { const e = GIANT.eye, k = GIANT.k(Math.max(GIANT.near, x - e[0])); return [e[0] + (x - e[0]) * k, e[1] + (y - e[1]) * k, e[2] + (z - e[2]) * k]; };
{ const [, ey, ez] = GIANT.eye, n = 16, w = (GIANT.x1 - 7.5) / n, o = { wall: 1 };
  for (let i = 0; i < n; i++) { const a = 7.5 + i * w, k = GIANT.kAt(a + w / 2), f = ey * (1 - k), c = ey + (GIANT.h - ey) * k, s = GIANT.half * k; B(a, a + w, f - 0.5, f, ez - s - 0.3, ez + s + 0.3, 'giant'); B(a, a + w, c, c + 0.4, ez - s - 0.3, ez + s + 0.3, 'giant', { roof: 1 }); B(a, a + w, f, c, ez - s - 0.4, ez - s, 'giant', o); B(a, a + w, f, c, ez + s, ez + s + 0.4, 'giant', o); }
  B(GIANT.x1, GIANT.x1 + 0.4, 0, 6, ez - 2, ez + 2, 'giant', o); B(7, 7.5, 5, 7.2, ez - 3.4, ez + 3.4, 'violet', o); }
// Gallery: hanging junk, a lamp on a rail with five stops, and a cloth that catches the shadow.
export const SHADE = { at: [14.7, 1.95, 8.8], w: 4.2, h: 2.9, lamp: (i) => [12.7 + i, 1.75, 4.6], rail: [14.7, 0, 4.6] };
B(12.5, 16.9, 0, 0.75, 4.5, 4.7, 'none', { prop: 1 }); B(12.8, 16.6, 0, 2.2, 6.3, 7.7, 'none', { prop: 1 });
// Mirror room: the message hangs on the wall behind you, but only in the mirror.
export const MESSAGE = [[-4.3, 2.5, 11.62], [4.3, 2.5, 11.62], [0, 4.15, 11.62]];
// What the clues can say about the real mask
export const TRAITS = [['silver', 'gold'], ['crying', 'smiling'], ['whole', 'cracked']];
export const CLUES = ['key', 'loop', 'mirror', 'ink', 'shadow', 'giant'];
export const CLUENAME = { key: 'The giant safe', loop: 'The endless corridor', mirror: 'The message in the mirror', ink: 'The broken writing', shadow: 'The shadow', giant: 'The false room' };
export const CLUENODE = { key: 'lib', loop: 'loopend', mirror: 'mir', ink: 'c0', shadow: 'gal', giant: 'gia' };
// Doors you can lock behind you, and rooms you can darken
export const DOORS = [{ id: 'lib', name: 'library', at: [-11.25, 0, 0], node: 'dl' }, { id: 'gal', name: 'gallery', at: [11.25, 0, 2.5], node: 'dg' }, { id: 'mir', name: 'mirror room', at: [0, 0, 11.25], node: 'dm', along: 'x' }];
export const doorBox = (d) => { const [a, b] = d.along ? [1.5, 0.12] : [0.12, 1.5]; return { x0: d.at[0] - a, x1: d.at[0] + a, y0: 0, y1: 3.2, z0: d.at[2] - b, z1: d.at[2] + b, wall: 1, door: 1 }; };
export const roomAt = (p) => p[0] < -11.25 ? 'lib' : p[2] > 11.25 ? 'mir' : p[0] > 11.25 ? 'gal' : 'hall';
// Empty frames to hide in: [x, y, z, turn, where you stand]
export const FRAMES = [[-17.4, 1.3, 7.94, Math.PI], [21, 1.3, 8.94, Math.PI], [10.94, 1.3, -3.2, -Math.PI / 2], [10.94, 5.8, 3.2, -Math.PI / 2]].map(([x, y, z, r]) => ({ at: [x + Math.sin(r) * 0.09, y, z + Math.cos(r) * 0.09], r, stand: [x + Math.sin(r) * 0.75, y - 1.3, z + Math.cos(r) * 0.75] }));

// ---- furniture: [x, y, z, turn] ----
const by = (k, u, v) => { const [x, z] = turn(k, u, v); return [x, 0, z, Math.PI - k * Math.PI / 2]; };
export const PROPS = {
  armour: [by(0, -3.2, -10.6), by(0, 3.2, -10.6), by(2, -3.4, -10.6), by(2, 3.4, -10.6), by(3, -3.4, -10.6), by(3, 3.4, -10.6), [-6.6, 0, 16.8, -Math.PI / 2], [6.6, 0, 12.2, Math.PI / 2]],
  palm: [[-10.4, 0, -10.4, 0], [-6.4, 0, 22.4, 1], [6.4, 0, 22.4, 2], [12.1, 0, 8.4, 3], [25.4, 0, 5, 1], [25.4, 0, -3.4, 2], [-12.3, 0, 4.4, 1], [-12.2, 0, -7.4, 2]],
  chair: [[-16.2, 0, 1.6, -0.9], [-22, 0, 1.9, 0.8], [-14, 0, 6.6, -2.4]],
  clock: [[-12.1, 0, 7.72, 0], [18.8, 0, 8.7, 0], by(1, -6.8, -10.75)],
  pile: [[-24.7, 0, 7.4, 0.4], [-25.2, 0, 3.1, 1.9], [-19.4, 0, 7.4, 0.8], [-20.1, 0.85, 0.05, 1.2], [-17.8, 0.85, 0, 2.4], [-14.6, 0, -6.6, 0.3], [-13.2, 4.5, 1.9, 1], [24.9, 0, 8.3, 2]],
};
for (const [k, r, h] of [['armour', 0.32, 2.1], ['palm', 0.24, 1.2], ['chair', 0.4, 1], ['clock', 0.26, 2.3]]) for (const [x, , z] of PROPS[k]) B(x - r, x + r, 0, h, z - r, z + r, 'none', { prop: 1 });

// ---- things the Eye can do ----
// Where the camera ends up for someone standing at p and looking along yaw/pitch.
export const fwd = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
export const FOCUS = 1.62, SIDE = 0.55;
export function rig(p, yaw, pitch, dist) { const f = fwd(yaw, pitch); return [p[0] + Math.cos(yaw) * SIDE - f[0] * dist, p[1] + FOCUS - f[1] * dist, p[2] - Math.sin(yaw) * SIDE - f[2] * dist]; }
const spot = (p, at, dist = 2.4, pitch = 0.14) => ({ p, at, yaw: Math.atan2(p[0] - at[0], p[2] - at[2]) + 0.15, pitch, dist });
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const SETS = {
  chand: { size: [0.72, 0.3, 2], n: 8 },
  shelf: { size: [0.86, 0.35, 2], n: 16 },
};
const run = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const EYES = [
  { id: 'east', set: 'chand', say: 'Bridge', at: [4.7, 13.4, 0], homes: run(8, (i) => ({ p: [1.9 + 0.7 * (i + 0.5), 13.35, 0], r: 0 })), spots: [-2.8, 2.2, 5.4].map((z) => spot([-8.2, LV[3], z], [4.7, 13.4, 0])) },
  { id: 'west', set: 'chand', say: 'Bridge', at: [-4.7, 13.4, 0], homes: run(8, (i) => ({ p: [-1.9 - 0.7 * (i + 0.5), 13.35, 0], r: 0 })), spots: [2.8, -2.2, -5.4].map((z) => spot([8.2, LV[3], z], [-4.7, 13.4, 0])) },
  { id: 'wall', set: 'chand', say: 'Wall', at: [0, 14.6, 0], homes: run(8, (i) => ({ p: [i % 2 ? 1.72 : -1.72, 13.86 + 0.72 * (i >> 1), 0], r: Math.PI / 2 })), spots: [-2.4, 2.8, 1].map((x) => spot([x, LV[3], 8.2], [0, 14.6, 0])) },
  { id: 'shelf', set: 'shelf', say: 'Stairs', at: [-18.5, 4.6, 6], homes: run(16, (i) => ({ p: [-25 + 0.84 * (i + 0.5), (i + 1) * 9 / 16 - 0.175, 6], r: 0 })), spots: [spot([-18.6, 0, -3.4], [-18.5, 4.6, 6], 3.4, 0.02), spot([-13.4, LV[1], -2], [-19, 4.4, 6], 1.3, 0.05), spot([-22.6, 0, -2.2], [-18, 4.6, 6], 3.2, 0.02)] },
];
for (const e of EYES) for (const s of e.spots) {
  s.eye = rig(s.p, s.yaw, s.pitch, s.dist);
  s.loose = e.homes.map((h, i) => { const k = [0.42, 0.78, 0.55, 1.12, 0.66, 0.36, 0.9, 0.5][(i * 3 + e.id.length) % 8] + hash(i) * 0.06; return { p: h.p.map((v, j) => s.eye[j] + (v - s.eye[j]) * k), s: k, r: h.r }; });
}
export const paintEye = (night, k) => [PAINT[k] + [-2.3, 1.9, -1.2][(night.paintAt + k) % 3], 1.95, 1.1];

// ---- masks ----
// open = direction with free space to look from
export const SPOTS = [
  { at: [-23.4, 0, -4.8], open: 0.9, room: 'lib', node: 'lib' }, { at: [-12.7, 4.5, -7.2], open: 0, room: 'lib', node: 'mezz' }, { at: [-23.6, 0, 3.4], open: 1.8, room: 'lib', node: 'lib' },
  { at: [24.2, 0, 7.2], open: -2.3, room: 'gal', node: 'gal' }, { at: [23.4, 0, -2.2], open: -0.7, room: 'gal', node: 'gal' }, { at: [13.2, 0, -5.5], open: 1.57, wide: 0.22, room: 'gal', node: null },
  { at: [-5, 0, 20.6], open: 2.4, room: 'mir', node: 'mir' }, { at: [5, 0, 20.6], open: -2.4, room: 'mir', node: 'mir' },
  { at: [0, 0, 0.6], open: 3.1, room: 'hall', node: 'c0' }, { at: [-9.25, 4.5, 6.4], open: 3.14, wide: 0.42, room: 'b1', node: '1c3' }, { at: [9.25, 9, 6.4], open: 3.14, wide: 0.42, room: 'b2', node: '2c2' }, { at: [-9.25, 9, -6.4], open: 0, wide: 0.42, room: 'b2', node: '2c0' }, { at: [9.25, 13.5, -6.4], open: 0, wide: 0.42, room: 'b3', node: '3c1' },
];
export function makeNight(rnd) {
  const pick = (n) => Math.floor(rnd() * n), mix = (a) => a.map((v) => [rnd(), v]).sort((p, q) => p[0] - q[0]).map((v) => v[1]);
  const used = new Set(), at = [];
  for (const i of mix(SPOTS.map((_, j) => j))) if (at.length < 6 && !used.has(SPOTS[i].room)) { used.add(SPOTS[i].room); at.push(i); }
  return { spot: Object.fromEntries(EYES.map((e) => [e.id, pick(3)])), paint: pick(3), paintAt: pick(3), door: pick(3), masks: at.map((i) => ({ at: i, ang: SPOTS[i].open + (rnd() - 0.5) * 2 * (SPOTS[i].wide || 0.75) })), real: pick(6), looks: mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 6).map((n) => [n & 1, (n >> 1) & 1, n >> 2]), traits: mix([0, 0, 1, 1, 2, 2]), key: pick(3), loop: pick(2), ink: pick(3), msg: pick(3), stop: pick(5), turns: BUSTS.map(() => (rnd() - 0.5) * 2.4) };
}

// ---- sight ----
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function hits(b, p, q) { // does segment p-q cross box b
  let lo = 0, hi = 1; const mn = [b.x0, b.y0, b.z0], mx = [b.x1, b.y1, b.z1];
  for (let i = 0; i < 3; i++) { const d = q[i] - p[i]; if (Math.abs(d) < 1e-9) { if (p[i] < mn[i] || p[i] > mx[i]) return false; continue; } const a = (mn[i] - p[i]) / d, c = (mx[i] - p[i]) / d; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c)); }
  return hi > lo;
}
const cols = boxes.filter((b) => b.col), walls = boxes.filter((b) => b.wall);
const mid = (t) => { const q = t.boxes.map((i) => boxes[i]); return [0, 1, 2].map((a) => q.reduce((s, b) => s + (b['xyz'[a] + 0] + b['xyz'[a] + 1]) / 2, 0) / q.length); };
for (const t of traps) t.at = mid(t);
const facing = (cam, f, p) => { const d = len(cam, p) || 1; return ((p[0] - cam[0]) * f[0] + (p[1] - cam[1]) * f[1] + (p[2] - cam[2]) * f[2]) / d; };
function coveredShare(cam, c, spread) {
  let n = 0; const pts = [[0, 0], [spread, spread], [-spread, -spread], [spread, -spread], [-spread, spread]];
  for (const [x, z] of pts) { const q = [c[0] + x, c[1], c[2] + z]; if (cols.some((b) => hits(b, cam, q))) n++; }
  return n / pts.length;
}
// What would the Eye do from this camera? near = 1 means lined up.
export function aim(night, acts, cam, f) {
  let best = { near: 0 };
  const offer = (o) => { if (o.near > best.near) best = o; };
  const busy = (kind, id) => acts.some((a) => a.kind === kind && a.id === id);
  for (const e of EYES) {
    if (acts.some((a) => a.kind === 'pieces' && EYES.find((q) => q.id === a.id).set === e.set && (a.id === e.id || a.age < 1.2))) continue;
    const s = e.spots[night.spot[e.id]], d = len(cam, s.eye);
    if (d < 8 && facing(cam, f, e.at) > 0.8) offer({ kind: 'pieces', id: e.id, near: d < 1.15 ? 1 : clamp(1 - (d - 1.15) / 6.5, 0, 0.94), eye: s.eye, say: e.say });
  }
  if (cam[0] > H + 0.5 && cam[1] < 6.5 && cam[2] > -4) for (let k = 0; k < 3; k++) {
    if (busy('paint', k)) continue;
    const e = paintEye(night, k), d = len(cam, e);
    if (facing(cam, f, [PAINT[k], 1.4, -4.2]) > 0.88) offer({ kind: 'paint', id: k, near: d < 1 ? 1 : clamp(1 - (d - 1) / 5, 0, 0.94), eye: e, say: 'Enter' });
  }
  if (cam[2] > H + 0.5 && !busy('mirror', night.door)) {
    const m = MDOOR[night.door], im = [m.x, 1.3, 2 * MIRROR.z - m.z], t = (MIRROR.z - cam[2]) / (im[2] - cam[2]), x = cam[0] + (im[0] - cam[0]) * t, c = facing(cam, f, im);
    if (x > MIRROR.x0 + 0.3 && x < MIRROR.x1 - 0.3 && c > 0.7) offer({ kind: 'mirror', id: night.door, near: c > 0.982 ? 1 : clamp((c - 0.7) / 0.29, 0, 0.94), say: 'Door' });
  }
  if (best.near < 1 && Math.abs(cam[0]) < H && Math.abs(cam[2]) < H) {
    const live = acts.find((a) => a.kind === 'pieces' && ['east', 'west'].includes(a.id) && a.age > 1.2);
    for (const t of live ? [...traps, { id: 'chand', at: EYES.find((e) => e.id === live.id).at }] : traps) {
      const d = len(cam, t.at); if (busy('erase', t.id) || d < 6 || facing(cam, f, t.at) < 0.93) continue;
      const c = coveredShare(cam, t.at, 0.75); if (c >= 0.8) offer({ kind: 'erase', id: t.id, near: 1, say: 'Erase' });
    }
  }
  return best;
}
// Paint thrown across the hall that only agrees from one place
export const INK = [[[2.8, 0, 9.2], 1.047, -0.25], [[-1.2, LV[1], -9.2], 3.927, -0.05], [[-9.2, LV[1], 1.2], 5.498, -0.05]].map(([p, yaw, pitch]) => ({ p, yaw, pitch, dist: 2.6 })), INKSIZE = [0.5, 0.195];
for (const s of INK) { s.eye = rig(s.p, s.yaw, s.pitch, s.dist); s.f = fwd(s.yaw, s.pitch); }
// Is this clue readable from here? 1 means yes.
export function clueView(plan, lamp, dark, id, cam, f) {
  if (dark[id === 'mirror' ? 'mir' : id === 'shadow' ? 'gal' : '']) return 0;
  if (id === 'ink') { const s = INK[plan.ink], d = len(cam, s.eye), c = f[0] * s.f[0] + f[1] * s.f[1] + f[2] * s.f[2]; return c < 0.8 || d > 7 ? 0 : d < 0.9 && c > 0.955 ? 1 : clamp(1 - (d - 0.9) / 6, 0, 0.94); }
  if (id === 'mirror') { if (cam[2] < 12.4 || cam[1] > 5) return 0; const m = MESSAGE[plan.msg], im = [m[0], m[1], 2 * MIRROR.z - m[2]], t = (MIRROR.z - cam[2]) / (im[2] - cam[2]), x = cam[0] + (im[0] - cam[0]) * t, y = cam[1] + (im[1] - cam[1]) * t; return x > MIRROR.x0 + 0.5 && x < MIRROR.x1 - 0.5 && y > MIRROR.y0 && y < MIRROR.y1 && facing(cam, f, im) > 0.965 ? 1 : 0; }
  if (id === 'shadow') return lamp === plan.stop && cam[0] > 11.6 && cam[1] < 5 && len(cam, SHADE.at) < 11.5 && facing(cam, f, SHADE.at) > 0.93 ? 1 : 0;
  return 0;
}

// ---- what is solid right now ----
export function pieceBox(set, h) { const [w, t, d] = SETS[set].size, a = h.r ? t : w, b = h.r ? w : t; return { x0: h.p[0] - a / 2, x1: h.p[0] + a / 2, y0: h.p[1] - b / 2, y1: h.p[1] + b / 2, z0: h.p[2] - d / 2, z1: h.p[2] + d / 2 }; }
export function solids(acts) {
  const gone = new Set(), more = [], open = new Set();
  for (const a of acts) {
    if (a.kind === 'erase' && a.age > RULE.warn && a.id !== 'chand') traps.find((t) => t.id === a.id).boxes.forEach((i) => gone.add(i));
    if (a.kind === 'pieces' && a.age > RULE.fly) { const e = EYES.find((q) => q.id === a.id); more.push(...e.homes.map((h) => pieceBox(e.set, h))); }
    if (a.kind === 'paint' && a.real) open.add(a.id);
    if (a.kind === 'door' && a.age > 0.45) more.push(doorBox(DOORS.find((d) => d.id === a.id)));
  }
  PAINT.forEach((x, k) => { if (!open.has(k)) more.push({ x0: x - 1.1, x1: x + 1.1, y0: 0, y1: 2.8, z0: -4.3, z1: -4.1 }); });
  more.push({ x0: 11.1, x1: 11.3, y0: 9, y1: 11.8, z0: -9.2, z1: -7, oneway: 1 });
  return boxes.filter((b, i) => !gone.has(i)).concat(more);
}
export function floorBelow(list, x, y, z) { let f = -9; for (const b of list) if (b.y1 <= y + 0.05 && b.y1 > f && x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1) f = b.y1; return f; }
export const blockedView = (p, q) => walls.some((b) => hits(b, p, q));

// ---- paths for the rival bots ----
export const nodes = {}, links = [];
const N = (id, x, y, z) => { nodes[id] = [x, y, z]; }, L = (...a) => { for (let i = 0; i + 1 < a.length; i++) links.push([a[i], a[i + 1]]); };
const R = 9.25;
for (let l = 1; l < 4; l++) {
  for (let k = 0; k < 4; k++) {
    N(`${l}c${k}`, ...((q) => [q[0], LV[l], q[1]])(turn(k, -R, -R))); N(`${l}m${k}`, ...((q) => [q[0], LV[l], q[1]])(turn(k, 0, -R)));
    const row = [`${l}c${k}`];
    if (k === l && l < 3) { N(`${l}in`, ...((q) => [q[0], LV[l], q[1]])(turn(k, -6.3, -R))); row.push(`${l}in`); }
    row.push(`${l}m${k}`);
    if (k === l - 1) { N(`${l}out`, ...((q) => [q[0], LV[l], q[1]])(turn(k, 2.9, -R))); row.push(`${l}out`); }
    row.push(`${l}c${(k + 1) % 4}`); nodes[`${l}row${k}`] = null; delete nodes[`${l}row${k}`]; links.push(['row', row]);
  }
}
for (let i = links.length - 1; i >= 0; i--) if (links[i][0] === 'row') { const [, r] = links.splice(i, 1)[0]; L(...r); }
for (let k = 0; k < 3; k++) { N(`s${k}a`, ...((q) => [q[0], LV[k], q[1]])(turn(k, -6.3, -6.6))); N(`s${k}b`, ...((q) => [q[0], LV[k + 1], q[1]])(turn(k, 2.9, -6.6))); L(`s${k}a`, `s${k}b`, `${k + 1}out`); if (k) L(`${k}in`, `s${k}a`); }
N('c0', 0, 0, 2); N('nw', -4, 0, -3); L('c0', 'nw', 's0a');
N('dl', -11.2, 0, 0); N('lib0', -14.5, 0, 0.9); N('lib', -21.6, 0, 1.6); L('c0', 'dl', 'lib0', 'lib');
N('dg', 11.2, 0, 2.5); N('gal', 18.6, 0, 1.6); L('c0', 'dg', 'gal');
N('door2', 25.2, 0, 2.3); N('loopend', 50, 0, 2.3); L('gal', 'door2', 'loopend'); N('dm', 0, 0, 11.2); N('mir', 0, 0, 17); L('c0', 'dm', 'mir'); N('gdoor', 6, 0, 19.3); N('gia', 12.4, GIANT.floor(12.4), 19.3); L('mir', 'gdoor', 'gia');
N('mz', -11.2, 4.5, -5); N('mezz', -12.9, 4.5, -5); L('1c0', 'mz', 'mezz'); N('mz2', -9.25, 4.5, -5); L('1m3', 'mz2', 'mz');
N('ge', 7.2, 13.5, 0); N('gw', -7.2, 13.5, 0); N('plat', 0, 13.5, 0); L('3m1', 'ge'); L('3m3', 'gw');
export function route(from, to, acts = []) {
  const on = acts.filter((a) => a.kind === 'pieces' && a.age > RULE.fly).map((a) => a.id), extra = [], shut = acts.filter((a) => a.kind === 'door').map((a) => DOORS.find((d) => d.id === a.id).node);
  if (on.includes('east')) extra.push(['ge', 'plat']); if (on.includes('west')) extra.push(['gw', 'plat']);
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let n = null; for (const o of open) if (n === null || dist[o] < dist[n]) n = o;
    if (n === to) break; open.delete(n);
    for (const [a, b] of [...links, ...extra]) { const m = a === n ? b : b === n ? a : null; if (!m || (shut.includes(m) && m !== to)) continue; const d = dist[n] + len(nodes[n], nodes[m]); if (d < (dist[m] ?? 1e9)) { dist[m] = d; prev[m] = n; open.add(m); } }
  }
  if (dist[to] === undefined) return null;
  const path = [to]; while (path[0] !== from) path.unshift(prev[path[0]]); return path;
}
export function nearestNode(p) { let b = null, s = 1e9; for (const [id, n] of Object.entries(nodes)) { const d = Math.hypot(n[0] - p[0], n[2] - p[2]) + Math.abs(n[1] - p[1]) * 6 + (blockedView([p[0], p[1] + 1, p[2]], [n[0], n[1] + 1, n[2]]) ? 40 : 0); if (d < s) { s = d; b = id; } } return b; }
export const SPAWN = [[-0.7, 0, 4.4], [0.7, 0, 4.4], [-2.1, 0, 4.7], [2.1, 0, 4.7], [-3.4, 0, 5.2], [3.4, 0, 5.2]];
