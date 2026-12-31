import { supported, spots, wings } from './rules.js';

// Flood from the next objective. Cache until the floor plan or objective changes.
// The north approach is shared by both gates, so the needle cannot reveal the fake.
const points = { ...spots, exit: [0, 3, -19] };
const key = (x, z) => x + 64 * z;
function distances(target, open, variant) {
  const [x, , z] = points[target],
    queue = [[x, Math.round(z)]],
    costs = new Map([[key(...queue[0]), 0]]);
  for (const [a, b] of queue) {
    for (const [i, j] of [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1],
    ]) {
      if (costs.has(key(i, j)) || !supported(i, j, open, 0.45, variant)) continue;
      costs.set(key(i, j), costs.get(key(a, b)) + 1);
      queue.push([i, j]);
    }
  }
  return costs;
}
export function compass() {
  let stamp, costs, target;
  return (s, [x, , z]) => {
    const options = wings.filter((w) => !s.solved.includes(w));
    const distance = (w) => Math.hypot(points[w][0] - x, points[w][2] - z);
    const best = options.sort((a, b) => distance(a) - distance(b))[0];
    if (s.exit) target = 'exit';
    else if (s.solved.length >= 2) target = 'model';
    else if (!options.includes(target) || distance(best) + 2 < distance(target)) target = best;
    const id = [target, s.open, s.variant].join('/');
    if (id !== stamp) {
      stamp = id;
      costs = distances(target, s.open, s.variant);
    }
    const [gx, , gz] = points[target];
    // Increase clearance as we look ahead so a player already at the edge can still turn back.
    const clear = (a, b) => {
      const steps = Math.ceil(Math.hypot(a - x, b - z) * 4);
      for (let n = 1; n <= steps; n++)
        if (
          !supported(
            x + ((a - x) * n) / steps,
            z + ((b - z) * n) / steps,
            s.open,
            Math.min(0.8, 0.16 + n * 0.16),
            s.variant,
          )
        )
          return false;
      return true;
    };
    let dx = gx - x,
      dz = gz - z;
    if (!clear(gx, gz)) {
      let min = Infinity;
      for (let a = Math.round(x) - 5; a <= Math.round(x) + 5; a++)
        for (let b = Math.round(z) - 5; b <= Math.round(z) + 5; b++) {
          const d = Math.hypot(a - x, b - z),
            cost = costs.get(key(a, b));
          if (d < 0.6 || cost == null || cost + d * 0.74 >= min || !clear(a, b)) continue;
          min = cost + d * 0.74;
          dx = a - x;
          dz = b - z;
        }
    }
    return {
      target,
      angle: Math.atan2(dx, -dz),
      arrived: s.exit ? z <= -17 && Math.abs(x) < 8 : distance(target) < 3.1,
    };
  };
}

export function beginGuide() {
  const $ = (id) => document.getElementById(id);
  const route = compass();
  let due = 0,
    marker,
    start,
    moved = false;
  const fine = matchMedia('(pointer:fine)').matches;
  return (s, pose, here, now) => {
    if (!start) start = pose.p;
    if (now >= due) {
      marker = route(s, pose.p);
      due = now + 120;
      const label = {
        library: 'Library',
        mirror: 'Mirrors',
        gallery: 'Gallery',
        model: 'Dollhouse',
        exit: 'North gates',
      }[marker.target];
      const tip = $('direction');
      tip.textContent = s.exit && marker.arrived ? 'Check the eyes' : label;
      $('map').setAttribute('aria-label', $('goal').textContent + '. ' + tip.textContent + '. Open map');
    }
    $('needle').style.transform = 'rotate(' + (marker.angle + pose.yaw) + 'rad)';
    $('needle').style.visibility = marker.arrived ? 'hidden' : 'visible';
    const coach = $('coach');
    moved = moved || Math.hypot(start[0] - pose.p[0], start[2] - pose.p[2]) > 1;

    coach.hidden =
      !!here || !!s.solved.length || moved || s.watch > 0 || !$('toast').hidden || !$('relay').hidden;
    if (!coach.hidden) {
      const tip = fine ? 'WASD to move · Drag to look' : 'Left thumb to move · Drag right side to look';
      if (coach.lastElementChild.textContent !== tip) coach.lastElementChild.textContent = tip;
    }
  };
}
