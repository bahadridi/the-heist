import assert from 'node:assert/strict';
import { handle, seat, snapshot, table, tick } from '../match.js';
import { legalMove, spots } from '../src/rules.js';

// These focused tests place players at stations. The route tests walk the map.
function setup(count = 3) {
  const room = table('CAFE', 0);
  let time = 0;
  const mail = [];
  const players = Array.from({ length: count }, (_, i) =>
    seat(
      room,
      'Guest ' + i,
      {
        send(s) {
          mail.push(JSON.parse(s));
        },
      },
      0,
    ),
  );
  const cmd = (p, t, args = {}) => handle(room, p, { t, ...args }, time);
  const state = (p) => snapshot(room, p, time);
  const wait = (dt) => {
    time += dt;
    tick(room, time);
  };
  const use = (p, at) => {
    p.p = [...spots[at]];
    cmd(p, 'use', { at });
  };
  const cast = (p, target, kind, wing = 'gallery') => cmd(p, 'cast', { target: target.id, kind, wing });
  const model = (p) => {
    p.solved = ['library', 'mirror'];
    use(p, 'model');
    assert.equal(state(p).panel, 'model');
  };
  const complete = (p) => cmd(p, 'drag', { values: state(p).targets, release: true });
  const pick = (p, q = state(p).trial, index = q.target) => cmd(p, 'pick', { index, nonce: q.nonce });
  cmd(players[0], 'start');
  return {
    room,
    a: players[0],
    b: players[1],
    c: players[2],
    mail,
    cmd,
    state,
    wait,
    use,
    cast,
    model,
    complete,
    pick,
  };
}

function puzzles() {
  for (const kind of ['motion', 'shade', 'change']) {
    const { room, a, b, cmd, state, wait, use, pick } = setup();
    assert.equal(new Set(Object.values(room.lineup)).size, 3);
    assert(Object.values(room.lineup).includes('classic'));
    assert.deepEqual(state(a).lineup, state(b).lineup);
    assert([0, 1, 2].includes(state(a).variant));
    room.lineup.library = kind;
    use(a, 'library');
    let q = state(a).trial;
    assert.equal(q.step, 0);
    assert.equal(q.kind, kind);
    assert.equal(state(b).trial, null);
    cmd(a, 'drag', { release: true, values: [0.5, 0.5] });
    assert.equal(state(a).trial.nonce, q.nonce);
    if (kind === 'change') {
      assert.equal(q.phase, 'study');
      assert.equal(q.seconds, 4.5);
      pick(a);
      wait(4.6);
      assert.equal(state(a).trial.phase, 'veil');
      pick(a);
      wait(0.6);
      assert.equal(state(a).trial.phase, 'answer');
      cmd(a, 'repeat');
      const repeat = state(a).trial;
      assert.notEqual(repeat.nonce, q.nonce);
      assert.equal(repeat.target, q.target);
      assert.equal(repeat.seed, q.seed);
      assert.equal(repeat.phase, 'study');
      wait(5.2);
      q = repeat;
    }
    assert(!state(a).trial.reveal);
    wait(7.1);
    assert(state(a).trial.reveal);
    pick(a, q, -1);
    assert.equal(state(a).trial.nonce, q.nonce);
    pick(a, q, (q.target + 1) % 4);
    if (kind === 'change') {
      assert.equal(state(a).trial.phase, 'study');
      assert.equal(state(a).trial.seconds, 4.5);
      assert.equal(state(a).trial.reveal, false);
    }
    assert.equal(state(a).trial.step, 0);
    assert.notEqual(state(a).trial.nonce, q.nonce);
    pick(a);
    assert.equal(state(a).trial.step, 0);
    wait(5.2);
    pick(a, q);
    assert.equal(state(a).trial.step, 0);
    pick(a);
    assert.equal(state(a).trial.step, 1);
    const saved = state(a).trial;
    cmd(a, 'close');
    assert.equal(state(a).trial, null);
    use(a, 'library');
    assert.equal(state(a).trial.step, 1);
    assert.equal(state(a).trial.seed, saved.seed);
    assert.notEqual(state(a).trial.nonce, saved.nonce);
    wait(5.2);
    pick(a);
    assert.deepEqual(state(a).charges, ['library']);
    assert.equal(state(a).panel, null);
    b.solved = ['gallery', 'mirror'];
    use(b, 'door');
    cmd(b, 'door', { choice: 'enter' });
    assert.equal(state(b).trial.step, 1);
    assert(state(b).trial.assist);
    wait(5.2);
    pick(b);
    assert(state(b).solved.includes('library'));
  }
  console.log('OK  changing lineup, three illusion types, replay, timings, nonces, close and shortcuts');
}

function sabotage() {
  {
    const { a, b, c, cmd, state, use, cast, wait } = setup();
    a.charges = ['gallery', 'library'];
    cast(a, b, 'double');
    assert.equal(state(a).mirage, null);
    assert.equal(state(c).mirage, null);
    assert.deepEqual(state(b).mirage, { kind: 'double', id: a.id, left: 30 });
    cast(a, b, 'turn', 'library');
    assert.deepEqual(state(a).charges, ['library']);
    cmd(b, 'expose', { kind: 'double' });
    assert.equal(state(b).mirage, null);
    assert(state(b).bonus);
    assert.equal(state(b).watch, 10);
    assert.equal(state(b).view, a.id);
    use(a, 'gallery');
    assert.deepEqual(state(b).trial, state(a).trial);
    wait(10.1);
    use(b, 'door');
    assert.equal(state(b).offer.flaw, null);
  }
  {
    const { a, b, c, cmd, state, use, cast } = setup();
    a.charges = ['gallery'];
    c.charges = ['library'];
    cmd(c, 'forge', { target: b.id, wing: 'library' });
    cast(a, b, 'double');
    use(b, 'door');
    assert.equal(state(b).offer.flaw, 'library');
    cmd(b, 'door', { choice: 'enter' });
    assert(state(c).bonus);
    assert(!state(a).bonus);
  }
  {
    const { a, b, c, cmd, state, use, cast, wait } = setup();
    a.charges = ['gallery', 'library'];
    cast(a, b, 'turn');
    cmd(b, 'expose', { kind: 'double' });
    assert(state(b).blocked);
    cmd(b, 'expose', { kind: 'turn' });
    assert(!state(b).watch);
    use(b, 'library');
    assert.equal(state(b).panel, 'library');
    assert.equal(state(b).mirage, null);
    assert(state(a).bonus);
    cast(a, c, 'turn', 'library');
    wait(31);
    assert.equal(state(c).mirage, null);
  }
  console.log('OK  double, silent catch, no overwriting, sign swap, blocked guesses, expiry');
}

function exits() {
  {
    const { a, b, c, room, cmd, state, model, cast, complete, wait } = setup();
    cast(a, b, 'exit');
    assert(!state(a).staged);
    model(a);
    cast(a, b, 'exit');
    assert(state(a).staged);
    assert.equal(state(b).mirage, null);
    cast(a, c, 'exit');
    assert.equal(c.mirage, null);
    wait(40);
    model(b);
    complete(b);
    assert.equal(state(b).mirage.kind, 'exit');
    assert.equal(state(b).mirage.left, 30);
    assert.equal(state(a).mirage, null);
    b.p = [-b.gate, 3, -23];
    cmd(b, 'use', { at: 'exit' });
    assert.equal(room.winners.length, 0);
    cmd(b, 'use', { at: 'decoy' });
    assert.deepEqual(b.p, [0, 0, -2.5]);
    assert.equal(b.yaw, 0);
    assert(state(b).exit);
    assert.equal(state(b).mirage, null);
    assert(state(a).bonus);
    wait(6);
    c.charges = ['gallery', 'mirror'];
    cmd(c, 'forge', { wing: 'gallery', target: b.id });
    cast(c, b, 'turn', 'mirror');
    assert.equal(state(b).mirage.kind, 'turn');
    b.p = [b.gate, 3, -23];
    cmd(b, 'use', { at: 'exit' });
    cmd(c, 'forge', { wing: 'mirror', target: b.id });
    wait(0.05);
    assert.equal(state(a).winner, b.id);
  }
  {
    const { a, b, model, cast, wait, complete, state } = setup();
    model(a);
    cast(a, b, 'exit');
    wait(91);
    model(b);
    complete(b);
    assert.equal(state(b).mirage, null);
  }
  {
    const { a, cmd, model, state, complete, wait } = setup(1);
    assert.equal(state(a).seal.side, 'both');
    model(a);
    complete(a);
    assert.equal(state(a).mirage.id, 'house');
    cmd(a, 'expose', { kind: 'exit' });
    assert.equal(state(a).mirage, null);
    assert.equal(state(a).watch, 0);
    a.p = [a.gate, 3, -23];
    cmd(a, 'use', { at: 'exit' });
    wait(0.05);
    assert(state(a).log.some((line) => line.includes('eyelashes')));
  }
  console.log('OK  two gates, staged exit, solo tell, fake teleport, expired trap and protected win');
}

function sealAndRoutes() {
  const { a, b, c, cmd, state, wait, mail } = setup();
  cmd(a, 'expose', { kind: 'turn' });
  assert.equal(mail.at(-1).text, 'Nothing to expose here.');
  const { symbol } = state(a).seal;
  assert.deepEqual(
    [a, b, c].map((p) => state(p).seal.side),
    ['left', 'right', 'left'],
  );
  assert.equal(state(b).seal.symbol, symbol);
  assert(!state(b).seal.canReveal);
  const socket = b.ws;
  b.ws = null;
  assert.equal(state(a).seal.side, 'both');
  assert(state(c).seal.canReveal);
  c.ws = null;
  assert(state(a).seal.canReveal);
  b.ws = c.ws = socket;
  assert(!state(c).seal.canReveal);
  cmd(a, 'seal', { symbol });
  cmd(a, 'seal', { symbol });
  assert(state(a).seal.solved);
  assert.equal(state(a).charges.length, 1);
  assert(mail.some((m) => m.text === 'Real gates have lashes above the eye.'));
  cmd(b, 'seal', { symbol: symbol === 'eye' ? 'moth' : 'eye' });
  cmd(b, 'seal', { symbol });
  assert(state(b).seal.solved);
  assert.equal(state(b).charges.length, 0);
  wait(45);
  assert(state(c).seal.canReveal);
  for (const variant of [0, 1, 2]) {
    for (const sign of [-1, 1]) {
      const expected = variant === 2 || (variant === 0 ? sign === -1 : sign === 1);
      const middle = [sign * 5, 1.5, -10];
      assert.equal(legalMove([sign * 5, 0, -4], middle, false, variant), expected);
      assert.equal(legalMove(middle, [sign * 16, 1.5, -10], false, variant), expected);
    }
  }
  console.log('OK  split seal, correct and incorrect one-shot guesses, late fallback, all catwalk variants');
}

export function testTricks() {
  puzzles();
  sabotage();
  exits();
  sealAndRoutes();
}
