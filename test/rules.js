import './guide.js';
import assert from 'node:assert/strict';
import { handle, seat, snapshot, table, tick } from '../match.js';
import { spots } from '../src/rules.js';
import { exerciseSockets } from './duel.js';
import { testTricks } from './tricks.js';

// Deterministic simulation clock. Move to each station through actual hall doors.
let t = 0;
const room = table('CAFE', t);
const guest = (name) => seat(room, name, { send() {} }, t);
const a = guest('A'),
  b = guest('B'),
  c = guest('C'),
  d = guest('D');
const cmd = (p, action, data = {}) => handle(room, p, { t: action, ...data }, t);
const use = (p, at) => cmd(p, 'use', { at });
const state = (p) => snapshot(room, p, t);
const drag = (p, values, release = true) => cmd(p, 'drag', { values, release });

function walk(p, ...route) {
  for (const point of route) {
    const pos = typeof point === 'string' ? spots[point] : point;
    const steps = Math.ceil(Math.hypot(...pos.map((x, i) => x - p.p[i])) / 1.45);
    const start = p.p;
    for (let i = 1; i <= steps; i++) {
      t += 0.25;
      const xyz = pos.map((x, j) => start[j] + ((x - start[j]) * i) / steps);
      cmd(p, 'move', { p: xyz, yaw: 0, pitch: 0 });
      assert.deepEqual(p.p, xyz);
    }
  }
}

function solve(p, wing) {
  use(p, wing);
  assert.equal(state(p).panel, wing);
  complete(p, wing);
}

function complete(p, wing) {
  if (state(p).trial) {
    const q = state(p).trial;
    drag(p, [0, 0]);
    assert.equal(state(p).trial.nonce, q.nonce);
    for (let step = q.step; step < 2; step++) {
      const trial = state(p).trial;
      assert.equal(trial.step, step);
      if (trial.kind === 'change') t += 5.2;
      cmd(p, 'pick', { index: trial.target, nonce: trial.nonce });
    }
    assert(state(p).solved.includes(wing));
    assert.equal(state(p).panel, null);
    return;
  }
  const { targets } = state(p);
  drag(p, [0, 0]);
  assert(!state(p).solved.includes(wing));
  drag(p, targets, false);
  assert(!state(p).solved.includes(wing));
  drag(p, targets);
  assert(state(p).solved.includes(wing));
  assert.equal(state(p).panel, null);
}

cmd(b, 'start');
assert.equal(room.phase, 'lobby');
cmd(a, 'start');
assert.equal(state(a).open, false);
const { deckHeight, legalMove } = await import('../src/rules.js');
assert.equal(deckHeight(0, -9, false), null);
assert.equal(legalMove([0, 0, -4], [0, 3, -14], false), false);
assert.equal(legalMove([0, 0, -4], [0, 3, -14], true), true);
assert.equal(room.phase, 'play');
cmd(a, 'move', { p: spots.library, yaw: 0, pitch: 0 });
assert.notDeepEqual(a.p, spots.library);
use(a, 'library');
assert.equal(state(a).panel, null);
walk(a, 'model');
use(a, 'model');
assert.equal(state(a).panel, null);
walk(a, 'library');
solve(a, 'library');
use(a, 'library');
assert.deepEqual(state(a).charges, ['library']);
assert.equal(state(a).panel, null);
cmd(a, 'forge', { wing: 'library', target: b.id });
assert.deepEqual(state(a).charges, []);
assert.equal(state(b).offer, null);
assert.equal(state(b).players.find((p) => p.id === a.id).solved, undefined);
assert(!JSON.stringify(state(b)).includes(a.token));
walk(b, 'door');
use(b, 'door');
assert.deepEqual(state(b).offer.flaw, 'library');
assert(!('by' in state(b).offer));
cmd(b, 'door', { choice: 'expose', flaw: 'library' });
assert.equal(state(b).watch, 10);
assert.equal(state(b).view, a.id);
assert.equal(state(b).bonus, true);
assert.deepEqual(state(a).log, []);
walk(a, 'model', 'mirror');
use(a, 'mirror');
assert.deepEqual(state(b).targets, state(a).targets);
assert.deepEqual(state(b).trial, state(a).trial);
drag(b, state(a).targets);
assert.equal(state(a).panel, 'mirror');
complete(a, 'mirror');
t += 10;
tick(room, t);
assert.equal(state(b).view, b.id);
assert.equal(state(b).panel, null);
assert.deepEqual(state(b).solved, []);
console.log('OK  two wings, distance checks, private views, silent catch and expiry');

cmd(a, 'forge', { wing: 'mirror', target: c.id });
walk(c, 'door');
use(c, 'door');
assert.equal(state(c).offer.flaw, 'mirror');
cmd(c, 'door', { choice: 'enter' });
assert.equal(state(a).bonus, true);
assert.equal(state(c).assist, false);
assert.deepEqual(c.p, spots[state(c).panel]);
complete(c, state(c).panel);

assert.equal(state(b).doorReady, false);
use(b, 'door');
assert.equal(state(b).panel, null);
walk(d, 'door');
use(d, 'door');
assert.equal(state(d).offer.flaw, null);
cmd(d, 'door', { choice: 'expose', flaw: 'mirror' });
assert.equal(state(d).panel, null);
assert.equal(state(d).view, d.id);
assert(!state(d).doorReady);
walk(b, 'model', 'library');
solve(b, 'library');
walk(b, 'model', 'door');
assert(state(b).doorReady);
use(b, 'door');
cmd(b, 'door', { choice: 'enter' });
assert.equal(state(b).assist, true);
const trial = state(b);
if (trial.trial) {
  assert.equal(trial.trial.step, 1);
  complete(b, trial.panel);
} else drag(b, [0, trial.targets[1]]);
assert(state(b).solved.includes(trial.panel));
console.log('OK  real/forged door transfer and locked shortcut axis');

walk(a, 'model');
use(a, 'model');
assert.deepEqual(state(a).locks, [true, false, false]);
drag(a, [0, 0, state(a).targets[2]]);
assert.equal(state(a).pulse, 1);
assert(state(c).open);
assert(!state(b).exit);
drag(a, [0, 0, 0]);
assert.deepEqual(state(a).locks, [true, false, true]);
assert.equal(state(a).pulse, 1);
drag(a, state(a).targets);
assert(state(a).exit);
use(a, 'exit');
assert.deepEqual(room.winners, []);
walk(a, 'mirror', 'passSouth');
use(a, 'passSouth');
assert.deepEqual(a.p, spots.passWest);
use(a, 'passWest');
assert.deepEqual(a.p, spots.passSouth);
walk(a, 'mirror', 'model', [0, 0, -4], [0, 3, -14], [state(a).gate, 3, -23]);
use(a, 'exit');
tick(room, t);
assert.equal(state(a).phase, 'over');
assert.equal(state(c).winner, a.id);
assert(state(c).log.some((line) => line.includes('fooled')));
cmd(a, 'start');
assert.equal(room.phase, 'play');
assert.deepEqual(state(b).solved, []);
assert.equal(state(b).bonus, false);
assert(!state(a).open);
assert(!state(a).exit);
for (const p of [a, b]) {
  walk(p, 'model', [-16, 0, 0], [-16, 0, -6], [-16, 3, -14], [-16, 3, -19], 'gallery');
  solve(p, 'gallery');
  walk(p, [16, 3, -19], [16, 3, -14], [16, 0, -6], 'mirror');
  solve(p, 'mirror');
  walk(p, 'model');
  use(p, 'model');
  drag(p, state(p).targets);
  walk(p, [0, 0, -4], [0, 3, -14], [state(p).gate, 3, -23]);
}
use(b, 'exit');
use(a, 'exit');
tick(room, t);
assert.deepEqual(state(c).winners, [b.id, a.id]);
cmd(a, 'lobby');
assert.equal(room.phase, 'lobby');
console.log('OK  model snaps, shared passage, escape, replay, same-tick tie and lobby reset');

cmd(a, 'start');
assert.equal(new Set(room.secrets).size, 3);
const hints = [
  [[-5, 3, -24], 0, 0],
  [[16, 3, -19], 0, 1],
  [[21, 0, 0], -Math.PI / 2, 0],
  [[0, 0, 1], 0, -0.7],
  [[-21, 0, 0], Math.PI / 2, 0],
];
const first = room.secrets[0];
const [pos, yaw, pitch] = hints.find((args) => first.found(...args));
a.p = b.p = pos;
for (const p of [a, b]) cmd(p, 'move', { p: pos, yaw, pitch });
assert(state(a).bonus);
assert(!state(b).bonus);
assert(!('secrets' in state(a)));
assert.equal(room.secrets.length, 2);
console.log('OK  secret pool, private award and one-shot trigger');

t += 16;
tick(room, t);
assert(state(a).ghost.item);
assert.equal(state(b).ghost.item, null);
assert(!state(b).ghost.canGuess);
const prop = state(a).ghost.item;
t += 3;
tick(room, t);
assert(state(b).ghost.canGuess);
cmd(b, 'guess', { item: prop });
cmd(b, 'guess', { item: prop });
assert.equal(state(b).charges.length, 1);
cmd(c, 'guess', { item: prop === 'key' ? 'rose' : 'key' });
assert.deepEqual(state(c).charges, []);
t += 22;
tick(room, t);
assert.equal(state(a).charges.length, 1);
assert.equal(state(a).ghost, null);
console.log('OK  travelling ghost, hidden item, one guess and bluff rewards');
testTricks();
await exerciseSockets();

// An incoming win can be processed just after the current frame timestamp.
const film = await import('../src/replay.js');
const ctx = new Proxy({}, { get: () => () => {} });
const canvas = { width: 740, height: 432, getContext: () => ctx };
film.record(state(a));
for (const stamp of [-80, 0, 1000, 18000]) film.replay(canvas, state(a), stamp);
console.log('OK  replay first frame and wraparound');
