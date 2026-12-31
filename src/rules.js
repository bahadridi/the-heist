// The Orrery. The client, collision code, map and replay share this floor plan.
// Each flat deck is [west, east, north, south, elevation].
export const decks = [
  [-8, 8, -4, 12, 0],
  [-8, 8, -25, -14, 3],
  [-22, -10, -6, 6, 0],
  [10, 22, -6, 6, 0],
  [-10, -8, -2, 2, 0],
  [8, 10, -2, 2, 0],
  [-19, -13, -22, -14, 3],
  [13, 19, -22, -14, 3],
  [-13, -8, -21, -17, 3],
  [8, 13, -21, -17, 3],
];
export const ramps = [
  [-18, -14, -14, -6],
  [14, 18, -14, -6],
];
export const span = [-2, 2, -14, -4];
export const SPAWN = [-0.8, 0.8, -2.5, 2.5, -4.2, 4.2].map((x) => [x, 0, 6.7]);
export const spots = {
  library: [-17, 0, 0],
  gallery: [-5, 3, -20],
  mirror: [17, 0, 0],
  model: [0, 0, 0.6],
  door: [-5, 0, -2.2],
  exit: [0, 3, -23],
  passWest: [-16, 0, 4.3],
  passSouth: [16, 0, 4.3],
};
export const wings = ['library', 'gallery', 'mirror'];
export const near = (p, id) =>
  Object.hasOwn(spots, id) && Math.hypot(...spots[id].map((v, i) => p[i] - v)) <= 3.15;
const inside = (x, z, [a, b, n, s]) => x >= a && x <= b && z >= n && z <= s;
export function deckHeight(x, z, open) {
  for (const d of decks) if (inside(x, z, d)) return d[4];
  for (const [a, b, n, s] of open ? [...ramps, span] : ramps) {
    if (x >= a && x <= b && z >= n && z <= s) return (3 * (s - z)) / (s - n);
  }
  return null;
}
export function supported(x, z, open, r = 0.36) {
  return (
    deckHeight(x - r, z, open) !== null &&
    deckHeight(x + r, z, open) !== null &&
    deckHeight(x, z - r, open) !== null &&
    deckHeight(x, z + r, open) !== null
  );
}
// Subdivide incoming moves so a low frame rate can't cut across the well.
export function legalMove(from, to, open) {
  const [x, y, z] = to;
  const floor = deckHeight(x, z, open);
  if (floor === null || y < floor - 0.25 || y > floor + 2.4) return false;
  const steps = Math.ceil(Math.hypot(x - from[0], z - from[2]) / 0.18);
  for (let i = 1; i <= steps; i++)
    if (!supported(from[0] + ((x - from[0]) * i) / steps, from[2] + ((z - from[2]) * i) / steps, open, 0.06))
      return false;
  return true;
}
