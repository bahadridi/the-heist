import assert from 'node:assert/strict';
import { compass } from '../src/guide.js';
import { supported, SPAWN, spots } from '../src/rules.js';

const cases = [
  [[], SPAWN],
  [['library'], [spots.library]],
  [['gallery'], [spots.gallery]],
  [['mirror'], [spots.mirror]],
  [
    ['library', 'mirror'],
    [spots.library, spots.mirror, spots.gallery],
  ],
  [['library', 'mirror'], [spots.model], true],
];
for (let variant = 0; variant < 3; variant++) {
  for (const [solved, starts, exit = false] of cases) {
    for (const start of starts) {
      const state = { solved, variant, exit, open: exit };
      const next = compass();
      let p = [...start],
        step = 0;
      for (; step < 300; step++) {
        const { target, angle, arrived } = next(state, p);
        assert(!solved.includes(target));
        if (arrived) break;
        const x = p[0] + 0.36 * Math.sin(angle),
          z = p[2] - 0.36 * Math.cos(angle);
        assert(supported(x, z, exit, 0.36, variant), 'Unsafe turn toward ' + target + ' from ' + p);
        p = [x, 0, z];
      }
      assert(step < 300, 'Stuck on layout ' + variant + ' from ' + start);
    }
  }
}
console.log('OK  compass across 39 routes on three floor plans');
