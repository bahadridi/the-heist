// The house simulation is independent of transport. Times are monotonic seconds.
import { randomInt, randomUUID } from 'node:crypto';
import { SPAWN, legalMove, spots, wings, near } from './src/rules.js';

const colors = ['#dc495c', '#23c4ae', '#eab24d', '#b592fc', '#e8e2d2', '#8fc952'];
const choose = (items) => items[randomInt(items.length)];
const aligned = (x, target) => Math.abs(x - target) <= 0.055000001;
const vector = (a, length) => Array.isArray(a) && a.length === length && a.every(Number.isFinite);
const at = (room, id) => room.players.find((p) => p.id === id);
const online = (p) => Boolean(p.ws);
export const host = (room) => room.players.find(online);
const send = (p, data) => p.ws?.send(JSON.stringify(data));
const note = (p, text) => send(p, { t: 'note', text });
const mist = (p, pos) => {
  p.p = [...pos];
  send(p, { t: 'warp', p: p.p });
};

export function table(code, now) {
  return {
    code,
    players: [],
    phase: 'lobby',
    seen: now,
    winners: [],
    pulse: 0,
    log: [],
    serial: 0,
    variant: 0,
    lineup: {},
  };
}

function puzzle(n) {
  const targets = Array.from({ length: n }, () => randomInt(20, 81) / 100);
  return {
    targets,
    values: targets.map((x) => (x < 0.5 ? 0.86 : 0.14)),
    locks: targets.map(() => false),
    assist: false,
  };
}

// A party shares the same mix of illusions. Every guest has private answers.
// Preserve the two kinds and the classic wing across a reconnect, never across
// a fresh race. The room serial invalidates duplicate and late pick messages.
function lineup(previous) {
  const classic = choose(wings);
  const kinds = ['change', 'motion', 'shade'];
  const result = {};
  for (const wing of wings)
    result[wing] = wing === classic ? 'classic' : kinds.splice(randomInt(kinds.length), 1)[0];
  if (previous && wings.every((wing) => result[wing] === previous[wing])) {
    const [a, b] = wings.filter((wing) => wing !== classic);
    [result[a], result[b]] = [result[b], result[a]];
  }
  return result;
}

function question(r, kind, step, assist, now) {
  return {
    kind,
    seed: randomInt(1, 0x7fffffff),
    target: randomInt(4),
    step,
    assist,
    nonce: ++r.serial,
    started: now,
    nextPick: now,
  };
}

function begin(r, p, wing, now, assist = false) {
  p.panel = wing;
  const kind = r.lineup[wing];
  const puzzle = p.puzzles[wing];
  if (kind === 'classic') {
    if (assist) {
      puzzle.assist = puzzle.locks[0] = true;
      puzzle.values[0] = puzzle.targets[0];
    }
    return;
  }
  if (!puzzle.kind || (assist && !puzzle.step))
    p.puzzles[wing] = question(r, kind, assist ? 1 : 0, assist, now);
  else {
    puzzle.started = now;
    puzzle.nonce = ++r.serial;
    puzzle.assist ||= assist;
  }
}

function trialView(q, now) {
  if (!q?.kind) return null;
  const { kind, seed, target, assist, step, nonce } = q;
  const studyEnd = q.started + 4.5;
  const answerAt = kind === 'change' ? q.started + 5.15 : q.started;
  const phase = now >= answerAt ? 'answer' : now < studyEnd ? 'study' : 'veil';
  const seconds = phase === 'answer' ? 0 : (phase === 'study' ? studyEnd : answerAt) - now;
  return { kind, seed, target, assist, step, nonce, phase, seconds, reveal: now >= answerAt + 7 };
}

function pick(r, p, m, now) {
  const q = p.puzzles[p.panel];
  if (
    !q?.kind ||
    now < q.nextPick ||
    m.nonce !== q.nonce ||
    !Number.isInteger(m.index) ||
    m.index < 0 ||
    m.index > 3 ||
    trialView(q, now).phase !== 'answer'
  )
    return;
  const hit = m.index === q.target;
  if (hit && q.step === 1) return master(r, p);
  const next = question(r, q.kind, hit ? 1 : q.step, q.assist, now);
  if (!hit) next.nextPick = now + 0.45;
  p.puzzles[p.panel] = next;
  note(p, hit ? 'One more round!' : 'The house fooled you. Try again.');
}

function repeat(r, p, now) {
  const q = p.puzzles[p.panel];
  if (q?.kind === 'change' && trialView(q, now).phase === 'answer') {
    q.started = now;
    q.nonce = ++r.serial;
  }
}

function reset(p, now) {
  Object.assign(p, {
    p: [...SPAWN[Number(p.id) - 1]],
    yaw: 0,
    pitch: 0,
    moved: now,
    distance: 1.5,
    climb: 3,
    solved: [],
    charges: [],
    bonus: false,
    panel: null,
    doorStage: -1,
    pending: null,
    offer: null,
    watchUntil: 0,
    watching: null,
    puzzles: { model: puzzle(3) },
    exit: false,
    gate: choose([-4.8, 4.8]),
    mirage: null,
    ward: 0,
    staged: false,
    sealTried: false,
  });
  for (const wing of wings) p.puzzles[wing] = puzzle(2);
}

export function seat(r, name, ws, now) {
  const i = colors.findIndex((color) => !r.players.some((p) => p.color === color));
  if (i < 0) return null;
  const plain = String(name || '')
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .trim()
    .slice(0, 16);
  const p = {
    id: String(i + 1),
    name: plain || 'Guest ' + (i + 1),
    token: randomUUID(),
    color: colors[i],
    ws,
  };
  reset(p, now);
  r.players.push(p);
  return p;
}

// Allow short packet bursts from a mobile connection, not accumulated credit
// for standing still. Use the same solid walls as the rendered world.
function move(r, p, m, now) {
  if (!vector(m.p, 3) || !Number.isFinite(m.yaw) || !Number.isFinite(m.pitch)) return;
  const dt = now - p.moved;
  p.moved = now;
  p.distance = Math.min(3.5, p.distance + dt * 9);
  p.climb = Math.min(8, p.climb + dt * 35);
  const [x, y, z] = m.p;
  const dist = Math.hypot(x - p.p[0], z - p.p[2]);
  const dy = Math.abs(y - p.p[1]);
  if (dist > p.distance || dy > p.climb || !legalMove(p.p, m.p, r.pulse > 0, r.variant)) {
    return mist(p, p.p);
  }
  p.distance -= dist;
  p.climb -= dy;
  p.p = m.p;
  p.yaw = m.yaw % (2 * Math.PI);
  p.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, m.pitch));
}

function snap(r, p, i, now) {
  const model = p.puzzles.model;
  if (model.locks[i]) return;
  model.locks[i] = true;
  model.values[i] = model.targets[i];
  if (i === 2 && ++r.pulse === 1) {
    for (const q of r.players) note(q, 'The skybridge rises! Two hidden portals open below.');
  }
  if (model.locks.every(Boolean)) {
    p.exit = true;
    if (r.players.length === 1) {
      p.mirage = { kind: 'exit', id: 'house', blocked: false, until: now + 30 };
    } else if (p.mirage?.pending && p.mirage.until > now) {
      p.mirage.pending = false;
      p.mirage.until = now + 30;
    }
    if (p.panel === 'model') p.panel = null;
    note(p, 'Cross the bridge. Look closely at the gate’s eye.');
  }
}

function reward(r, p, now) {
  if (p.bonus) return;
  p.bonus = true;
  const i = p.puzzles.model.locks.indexOf(false);
  if (i >= 0) snap(r, p, i, now);
}

function drag(r, p, m, now) {
  const trial = p.puzzles[p.panel];
  if (!trial || trial.kind || !vector(m.values, trial.values.length) || m.values.some((x) => x < 0 || x > 1))
    return;
  trial.values = m.values.map((x, i) => (trial.locks[i] ? trial.targets[i] : x));
  if (m.release !== true) return;
  const good = trial.values.map((x, i) => aligned(x, trial.targets[i]));
  if (p.panel === 'model') {
    good.forEach((ok, i) => {
      if (ok) snap(r, p, i, now);
    });
  } else if (good.every(Boolean)) master(r, p);
}

function master(r, p) {
  const wing = p.panel;
  p.solved.push(wing);
  p.charges.push(wing);
  p.panel = null;
  if (p.solved.length === wings.length) p.pending = null;
  r.log.push(p.name + ' mastered the ' + wing + '.');
  note(
    p,
    p.solved.length === 1
      ? r.players.some((q) => q !== p && online(q))
        ? 'One more wing to solve. Open Tricks to fool a friend.'
        : 'One more wing to solve. Follow the arrow.'
      : 'Both solved! Build the arch at the dollhouse.',
  );
}

// A discreet signal to the entire table, a single private reward to the finder.
// Pick without replacement. Neither conditions nor owners go into public state.
const secrets = [
  {
    title: 'Under the portrait',
    omen: 'The portraits turn their backs.',
    found: ([x, y, z]) => x < -3 && y >= 3 && z < -23,
  },
  {
    title: 'Vertigo',
    omen: 'Footsteps sound on the ceiling.',
    found: ([x, y, z], yaw, pitch) => y >= 3 && Math.abs(x) > 13 && z < -16 && pitch > 0.75,
  },
  {
    title: 'Face the glass',
    omen: 'The mirrors mist over.',
    found: ([x, y, z], yaw) => x > 20 && Math.abs(z) < 3 && Math.sin(yaw) < -0.9,
  },
  {
    title: 'The orrery',
    omen: 'The clock strikes thirteen.',
    found: ([x, y, z], yaw, pitch) => Math.hypot(x, z) < 2.8 && y < 2 && pitch < -0.55,
  },
  {
    title: 'Lost volume',
    omen: 'A page turns in the library.',
    found: ([x, y, z], yaw) => x < -20 && y < 2 && z > -6.6 && z < 2.6 && Math.sin(yaw) > 0.9,
  },
];

function discover(r, p, now) {
  if (p.bonus) return;
  const i = r.secrets.findIndex((s) => s.found(p.p, p.yaw, p.pitch));
  if (i < 0) return;
  const [secret] = r.secrets.splice(i, 1);
  reward(r, p, now);
  for (const q of r.players) note(q, q === p ? secret.title + ' • One free alignment.' : secret.omen);
  r.log.push(p.name + ' discovered “' + secret.title + '”.');
}

const doorReady = (p) => p.doorStage !== p.solved.length && p.solved.length < wings.length;

// Only the target can see a mirage. A delayed second exit occupies the same
// slot but starts its visible lifetime when the victim finishes the model.
function active(p, now) {
  const effect = p.mirage;
  return effect?.until > now && !effect.pending ? effect : null;
}

function illusion(p, now) {
  const effect = active(p, now);
  if (!effect) return null;
  return { kind: effect.kind, id: effect.id, left: effect.until - now };
}

function clearMirage(p, now) {
  if (p.pending?.source === p.mirage) p.pending = null;
  if (p.offer?.source === p.mirage) p.offer = { wing: p.offer.wing, flaw: null };
  p.mirage = null;
  p.ward = now + 5;
}

function cast(r, p, m, now) {
  const q = at(r, m.target);
  if (!q?.ws || p === q || q.mirage?.until > now || q.ward > now || r.winners.includes(q.id))
    return note(p, 'That guest is protected. Choose someone else.');
  const kind = m.kind;
  if (kind === 'exit') {
    if (p.staged || p.panel !== 'model') return;
    p.staged = true;
  } else {
    const i = p.charges.indexOf(m.wing);
    if (i < 0 || !['turn', 'double'].includes(kind)) return;
    p.charges.splice(i, 1);
  }
  const pending = kind === 'exit' && !q.exit;
  const effect = (q.mirage = { kind, id: p.id, pending, blocked: false, until: now + (pending ? 90 : 30) });
  if (kind === 'double' && doorReady(q) && !(q.pending?.until > now))
    q.pending = { source: effect, by: p.id, flaw: m.wing, until: effect.until };
  r.log.push(
    p.name +
      ' staged a ' +
      { exit: 'false gate', turn: 'sign swap', double: 'shadowless twin' }[kind] +
      ' for ' +
      q.name +
      '.',
  );
  note(p, 'Your illusion is set for ' + q.name + '.');
}

function caught(r, p, owner, now) {
  reward(r, p, now);
  r.log.push(p.name + ' saw through ' + owner.name + '’s forgery.');
  if (owner.ws) {
    p.watching = owner.id;
    p.watchUntil = now + 10;
    note(p, 'Caught! You have ten seconds through ' + owner.name + '’s eyes.');
  } else note(p, 'Forgery exposed. Its maker is offline.');
}

function expose(r, p, kind, now) {
  const effect = active(p, now);
  if (!effect) return note(p, 'Nothing to expose here.');
  if (effect.blocked || !['turn', 'double', 'exit'].includes(kind)) return;
  if (kind !== effect.kind) {
    effect.blocked = true;
    return note(p, 'Wrong tell. This illusion can no longer be challenged.');
  }
  clearMirage(p, now);
  if (effect.id === 'house') {
    r.log.push(p.name + ' spotted the false gate by its eyelashes.');
    return note(p, 'You saw through the house. The true gate remains.');
  }
  caught(r, p, at(r, effect.id), now);
}

function fooled(r, p, now) {
  const effect = active(p, now);
  clearMirage(p, now);
  const owner = at(r, effect.id);
  if (owner) {
    reward(r, owner, now);
    note(owner, p.name + ' fell for your illusion!');
  }
  r.log.push(
    (owner?.name || 'The house') +
      ' fooled ' +
      p.name +
      ' with a ' +
      { exit: 'false gate', turn: 'sign swap', double: 'shadowless twin' }[effect.kind] +
      '.',
  );
}

function gate(r, p, station, now) {
  const x = station === 'exit' ? p.gate : -p.gate;
  if (Math.hypot(x - p.p[0], 3 - p.p[1], -23 - p.p[2]) > 3.15) return note(p, 'Step closer.');
  if (!p.exit) return note(p, 'Build your escape in the dollhouse.');
  if (station === 'decoy') {
    if (active(p, now)?.kind !== 'exit') return;
    fooled(r, p, now);
    p.yaw = 0;
    p.pitch = -0.07;
    mist(p, [0, 0, -2.5]);
    return note(p, 'A false gate! Your arch still stands.');
  }
  // Finalize on the next simulation tick so simultaneous crossings tie.
  if (!r.winners.includes(p.id)) r.winners.push(p.id);
}

function forge(r, p, m, now) {
  const target = at(r, m.target);
  const i = p.charges.indexOf(m.wing);
  if (
    i < 0 ||
    !target?.ws ||
    target === p ||
    !doorReady(target) ||
    target.pending?.until > now ||
    target.ward > now ||
    r.winners.includes(target.id)
  )
    return note(p, 'That frame is unavailable. Try another guest.');
  p.charges.splice(i, 1);
  target.pending = { by: p.id, flaw: m.wing, until: now + 90 };
  r.log.push(p.name + ' planted a false shortcut for ' + target.name + '.');
  note(p, 'A forgery awaits ' + target.name + ' at the painted door.');
}

function use(r, p, station, now) {
  if (station === 'exit' || station === 'decoy') return gate(r, p, station, now);
  if (typeof station !== 'string' || !Object.hasOwn(spots, station)) return;
  if (!near(p.p, station)) return note(p, 'Step closer.');
  if (wings.includes(station)) {
    if (active(p, now)?.kind === 'turn' && (station === 'library' || station === 'mirror')) fooled(r, p, now);
    if (p.solved.includes(station)) return note(p, 'You already know that trick.');
    begin(r, p, station, now);
  } else if (station === 'door') {
    if (!doorReady(p)) return note(p, 'Learn another trick before using this door again.');
    p.doorStage = p.solved.length;
    const options = wings.filter((w) => !p.solved.includes(w));
    const fake = p.pending?.until > now ? p.pending : null;
    p.offer = { wing: choose(options), flaw: fake?.flaw ?? null, by: fake?.by, source: fake?.source };
    p.pending = null;
    p.panel = station;
  } else if (station === 'model') {
    if (p.solved.length < 2) return note(p, 'Solve two different wings first.');
    if (p.exit) return note(p, 'Your north door is ready.');
    p.panel = station;
  } else if (station === 'passWest' || station === 'passSouth') {
    if (!r.pulse) return note(p, 'The staircase controls this passage.');
    mist(p, station === 'passWest' ? spots.passSouth : spots.passWest);
  }
}

function door(r, p, m, now) {
  if (p.panel !== 'door' || !p.offer || !['enter', 'expose', 'walk'].includes(m.choice)) return;
  const { wing, flaw, by, source } = p.offer;
  p.offer = null;
  p.panel = null;
  const owner = at(r, by);
  const linked = source && source === p.mirage;
  if (linked) clearMirage(p, now);
  if (m.choice === 'walk') return;
  if (m.choice === 'expose') {
    if (!owner || !flaw || m.flaw !== flaw || source?.blocked) return note(p, 'No proof. The painting closes.');
    return caught(r, p, owner, now);
  }
  if (owner) {
    reward(r, owner, now);
    note(owner, p.name + ' fell for your forgery!');
    note(p, 'A forgery! Solve the whole trick.');
    r.log.push(owner.name + ' fooled ' + p.name + ' at the painted door.');
  } else
    note(
      p,
      r.lineup[wing] === 'classic'
        ? 'Real shortcut! Only vertical alignment remains.'
        : 'Real shortcut! Only one choice remains.',
    );
  mist(p, spots[wing]);
  begin(r, p, wing, now, !owner);
}

const symbols = ['crown', 'eye', 'moth', 'hourglass'];

function seal(r, p, symbol) {
  if (p.sealTried || !symbols.includes(symbol)) return;
  p.sealTried = true;
  if (symbol !== r.seal) {
    r.log.push(p.name + ' misread the broken seal.');
    return note(p, 'The seal crumbles. No second guess.');
  }
  giveTrick(p);
  note(p, 'Real gates have lashes above the eye.');
  r.log.push(p.name + ' restored the ' + symbol + ' seal.');
}

function sealView(r, p, now) {
  if (r.phase !== 'play') return null;
  const offset = r.players.indexOf(p) % 2;
  const partner = r.players.some((q, i) => online(q) && i % 2 !== offset);
  return {
    symbol: r.seal,
    side: !partner ? 'both' : offset ? 'right' : 'left',
    solved: p.sealTried,
    canReveal: now - r.started >= 45 || !partner,
  };
}

// Each crossing has a single witness. Only that phone sees the prop.
// Rooms run on server time, so reconnecting never restarts the procession.
function crossing(r, now) {
  if (r.phase !== 'play') return;
  const live = r.players.filter(online);
  if (r.relay && now >= r.relay.end) {
    const g = r.relay;
    if (g.wrong > 0) giveTrick(at(r, g.order[0]));
    r.log.push(at(r, g.order[0]).name + ' saw the ' + g.item + '. ' + g.wrong + ' guessed wrong.');
    for (const p of live)
      note(
        p,
        'The ghost carried a ' +
          g.item +
          '. ' +
          (p.id === g.order[0] && g.wrong
            ? 'Open Tricks to fool a friend.'
            : g.right.has(p.id)
              ? 'Open Tricks to fool a friend.'
              : ''),
      );
    r.relay = null;
  }
  if (r.relay || live.length < 2 || now < r.nextGhost) return;
  const offset = r.round++ % live.length;
  const order = live
    .slice(offset)
    .concat(live.slice(0, offset))
    .map((p) => p.id);
  r.relay = {
    order,
    start: now,
    item: choose(['key', 'rose']),
    end: now + order.length * 2.8 + 9,
    right: new Set(),
    voted: new Set(),
    wrong: 0,
  };
  r.nextGhost = r.relay.end + 42;
}
function giveTrick(p) {
  if (p.charges.length < 4) p.charges.push(choose(wings));
}
function guess(r, p, m, now) {
  const g = r.relay;
  if (
    !g ||
    g.voted.has(p.id) ||
    g.order[0] === p.id ||
    !g.order.includes(p.id) ||
    now < g.start + 2.8 ||
    now >= g.end ||
    !['key', 'rose'].includes(m.item)
  )
    return;
  g.voted.add(p.id);
  if (g.item === m.item) {
    g.right.add(p.id);
    giveTrick(p);
  } else g.wrong++;
}
function ghostView(r, p, now) {
  const g = r.relay;
  if (!g || r.phase !== 'play') return null;
  const index = g.order.indexOf(p.id);
  return {
    witness: g.order[0],
    item: index === 0 ? g.item : null,
    progress: (now - g.start) / 2.8 - index,
    left: Math.ceil(g.end - now),
    canGuess: index > 0 && now >= g.start + 2.8 && !g.voted.has(p.id),
    next: g.order[index + 1],
  };
}

function stopWatching(p) {
  p.watching = null;
  p.watchUntil = 0;
}

export function handle(r, p, m, now) {
  if (p === host(r) && ((m.t === 'start' && r.phase !== 'play') || (m.t === 'lobby' && r.phase === 'over'))) {
    r.phase = m.t === 'start' ? 'play' : 'lobby';
    r.log = [];
    r.variant = randomInt(3);
    r.lineup = lineup(r.lineup);
    r.seal = choose(symbols);
    const pool = [...secrets];
    r.secrets = Array.from({ length: 3 }, () => pool.splice(randomInt(pool.length), 1)[0]);
    r.winners = [];
    r.pulse = 0;
    r.started = now;
    r.relay = null;
    r.nextGhost = now + 15;
    r.round = 0;
    r.players = r.players.filter(online);
    for (const q of r.players) {
      reset(q, now);
      mist(q, q.p);
    }
    return;
  }
  if (r.phase !== 'play' || r.winners.includes(p.id)) return;
  if (m.t === 'guess') return guess(r, p, m, now);
  if (m.t === 'unwatch') return stopWatching(p);
  if (p.watching && now < p.watchUntil) return;
  if (m.t === 'seal') return seal(r, p, m.symbol);
  if (m.t === 'pick') return pick(r, p, m, now);
  if (m.t === 'repeat') return repeat(r, p, now);
  if (m.t === 'cast') return cast(r, p, m, now);
  if (m.t === 'expose') return expose(r, p, m.kind, now);
  if (m.t === 'close') {
    p.panel = p.offer = null;
  } else if (m.t === 'drag') drag(r, p, m, now);
  else if (m.t === 'door') door(r, p, m, now);
  else if (m.t === 'forge') forge(r, p, m, now);
  else if (!p.panel && m.t === 'move') {
    move(r, p, m, now);
    discover(r, p, now);
  } else if (!p.panel && m.t === 'use') use(r, p, m.at, now);
}

export function tick(r, now) {
  crossing(r, now);
  if (r.phase === 'play' && r.winners.length) {
    r.phase = 'over';
    r.ended = now;
    for (const id of r.winners) r.log.push(at(r, id).name + ' walked through the impossible door.');
    for (const p of r.players) p.panel = p.offer = null;
  }
  for (const p of r.players) {
    if (p.watching && (r.phase !== 'play' || now >= p.watchUntil || !at(r, p.watching)?.ws)) stopWatching(p);
  }
}

// Explicit per-recipient allowlist. A caught forgery grants the live view, not
// the owner's token, private progression, action history or other players' UI.
export function snapshot(r, p, now) {
  const view = (p.watchUntil > now && at(r, p.watching)) || p;
  const puzzle = view.puzzles[view.panel];
  return {
    t: 's',
    ghost: ghostView(r, p, now),
    variant: r.variant,
    lineup: r.lineup,
    seal: sealView(r, p, now),
    trial: trialView(puzzle, now),
    gate: view.gate,
    viewExit: view.exit,
    mirage: r.phase === 'play' ? illusion(view, now) : null,
    blocked: !!active(view, now)?.blocked,
    staged: p.staged,
    code: r.code,
    phase: r.phase,
    host: host(r)?.id,
    me: p.id,
    players: r.players.map(({ id, name, color, p, yaw, pitch, ws }) => ({
      id,
      name,
      color,
      p,
      yaw,
      pitch,
      online: !!ws,
    })),
    view: view.id,
    watch: Math.max(0, p.watchUntil - now),
    open: r.pulse > 0,
    pulse: r.pulse,
    exit: p.exit,
    solved: p.solved,
    doorReady: doorReady(p),
    charges: p.charges,
    bonus: p.bonus,
    panel: view.panel,
    values: puzzle?.values || [],
    targets: puzzle?.targets || [],
    assist: puzzle?.assist || false,
    locks: puzzle?.locks || [false, false, false],
    offer: view.offer && { wing: view.offer.wing, flaw: view.offer.flaw },
    winner: r.phase === 'over' ? r.winners[0] : null,
    winners: r.phase === 'over' ? r.winners : [],
    log: r.phase === 'over' ? r.log : [],
    elapsed: r.phase === 'lobby' ? 0 : Math.floor((r.phase === 'over' ? r.ended : now) - r.started),
  };
}
