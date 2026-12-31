// Metres. North is -Z, origin at the centre of the grand hall.
export const spots = {
  library: [-16, 0, 0],
  gallery: [18, 0, 1],
  mirror: [0, 0, 16],
  model: [0, 0, 0.6],
  door: [-7, 0, -5],
  exit: [0, 0, -10.75],
  passWest: [-17.4, 0, 6.9],
  passSouth: [-6, 0, 14.6],
};
export const wings = ['library', 'gallery', 'mirror'];
export const near = (p, at) =>
  Object.hasOwn(spots, at) && Math.hypot(...spots[at].map((x, i) => x - p[i])) <= 3.15;
