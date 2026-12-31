import { drawSeal } from './seal.js';
import { drawSpectacle, hitSpectacle } from './spectacles.js';
import { wings, spots, near } from './rules.js';
const $ = (id) => document.getElementById(id);
const names = { motion: 'The living grain', shade: 'The false shadow', change: 'The vanishing act' };
const action = { motion: 'Find the motion', shade: 'Match the shade', change: 'Catch the change' };
const tricks = {
  turn: [
    'Turn the house',
    'Swap the island signs and send the world spinning overhead. Persuade a friend to enter the wrong wing.',
  ],
  double: [
    'Shadowless twin',
    'Your double runs toward the painted door. It lays a fake shortcut if the frame is free.',
  ],
  forge: ['Paint a shortcut', 'Leave a convincing shortcut in the painted door for up to 90 seconds.'],
  exit: [
    'Stage a false escape',
    'A second gate appears when they finish the model. A bad choice sends them back across the bridge.',
  ],
};
const evidence = {
  turn: 'The signs contradict the compass',
  double: 'A runner has no shadow',
  exit: 'A gate has lashes underneath',
};
const sourceName = { gallery: 'Split seam', library: 'False scale', mirror: 'Mirror hinge' };

export function interactable(state, pos) {
  // Use the same label for both exits. Do not reveal a trick through a prompt.
  if (state.exit && Math.hypot(pos[0] - state.gate, pos[1] - 3, pos[2] + 23) <= 3.15) return 'exit';
  if (
    state.exit &&
    state.mirage?.kind === 'exit' &&
    Math.hypot(pos[0] + state.gate, pos[1] - 3, pos[2] + 23) <= 3.15
  )
    return 'decoy';
  const allowed = Object.keys(spots).filter(
    (k) =>
      k !== 'exit' &&
      near(pos, k) &&
      !state.solved.includes(k) &&
      (!k.startsWith('pass') || state.open) &&
      (k !== 'door' || state.doorReady) &&
      (k !== 'model' || (state.solved.length >= 2 && !state.exit)),
  );
  const dist = (k) => Math.hypot(...spots[k].map((v, i) => pos[i] - v));
  return allowed.sort((a, b) => dist(a) - dist(b))[0];
}
export function promptFor(state, at, actions) {
  if (at === 'decoy' || at === 'exit') return 'Cross the gate';
  if (wings.includes(at) && state.mirage?.kind === 'turn') return 'Study illusion';
  return action[state.lineup?.[at]] || actions[at];
}

export function stagecraft({ get, show, write, button, sheet, send, toast, cue }) {
  let compare = 0,
    full = false,
    sealStamp = '',
    touch = null;
  const rivals = () => get().players.filter((p) => p.id !== get().me && p.online);
  const close = () => {
    show('sheet', false);
    show('sealPanel', false);
  };
  const sendClose = (m) => {
    send(m);
    close();
  };
  const trial = $('trial');
  function pick(index, nonce) {
    const s = get();
    if (!s?.trial || s.watch || s.trial.phase !== 'answer' || nonce !== s.trial.nonce || index < 0) return;
    send({ t: 'pick', index, nonce });
  }
  trial.addEventListener('pointerdown', (e) => {
    const q = get()?.trial;
    if (!q || q.phase !== 'answer') return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, nonce: q.nonce };
  });
  trial.addEventListener('pointerup', (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const b = trial.getBoundingClientRect();
    if (Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 24)
      pick(hitSpectacle(b.width, b.height, e.clientX - b.x, e.clientY - b.y), touch.nonce);
    touch = null;
  });
  $('shadeRange').oninput = (e) => (compare = Number(e.target.value) / 100);
  $('repeat').onclick = () => send({ t: 'repeat' });
  function sync(s, prev) {
    const q = s.trial;
    if (!s.panel || s.watch) show('stageGate', false);
    if (s.phase !== 'play' || s.watch || s.panel) show('sealPanel', false);
    if (s.phase !== 'play') return;
    show('seal', !!s.seal && !s.seal.solved);
    show('stageGate', s.panel === 'model' && !s.staged && !s.watch && rivals().length > 0);
    show('shadeControl', q?.kind === 'shade' && !s.watch);
    show('repeat', q?.kind === 'change' && q.phase === 'answer' && !s.watch);
    if (!q) return;
    if (q.nonce !== prev?.trial?.nonce || s.view !== prev?.view) {
      compare = 0;
      $('shadeRange').value = 0;
      if (prev?.trial && q.step > prev.trial.step) cue(660, 0.25);
    }
    write('title', names[q.kind] + ' · ' + (q.step + 1) + '/2');
    let prompt;
    if (q.kind === 'change') {
      prompt =
        q.phase === 'study'
          ? 'Remember all four objects. ' + Math.ceil(q.seconds) + 's'
          : q.phase === 'veil'
            ? 'Watch closely…'
            : 'Tap the object that changed.';
    } else if (q.kind === 'motion')
      prompt = q.reveal ? 'Tap the outline in the grain.' : 'Tap the figure swimming against the grain.';
    else prompt = 'Lower the samples. Tap the centre tile whose seam disappears.';
    write('hint', prompt);
  }
  function draw(c, w, h, q, t) {
    drawSpectacle(c, w, h, { ...q, compare }, t);
  }
  function targets(root, kind, wing) {
    const div = document.createElement('div');
    div.className = 'targets';
    root.append(div);
    for (const p of rivals()) {
      const target = button(div, p.name, () =>
        sendClose({ t: kind === 'forge' ? 'forge' : 'cast', kind, wing, target: p.id }),
      );
      target.style.borderLeft = '4px solid ' + p.color;
    }
  }
  function cast(kind) {
    const s = get();
    const root = sheet(tricks[kind][0], '<p>' + tricks[kind][1] + '</p>');
    if (kind === 'exit') {
      root.insertAdjacentHTML('beforeend', '<p>One free performance. Choose your audience.</p>');
      targets(root, kind);
      return;
    }
    const choices = [...new Set(s.charges)];
    let selected = choices[0];
    const pickers = document.createElement('div');
    root.append(pickers);
    const redraw = () => {
      pickers.replaceChildren();
      for (const wing of choices)
        button(pickers, sourceName[wing], () => {
          selected = wing;
          redraw();
        }).classList.toggle('chosen', wing === selected);
      root.querySelector('.targets')?.remove();
      targets(root, kind, selected);
    };
    root.insertAdjacentHTML('beforeend', '<p>Tap a guest to spend one trick.</p>');
    redraw();
    button(root, 'Other tricks', menu).className = 'bare';
  }
  function expose() {
    const root = sheet(
      'Call a bluff',
      '<p>You get one accusation per illusion. A correct call dispels it and lets you borrow the forger’s eyes for ten seconds.</p>',
    );
    for (const [kind, label] of Object.entries(evidence)) {
      button(root, label, () => sendClose({ t: 'expose', kind })).className = 'evidence';
    }
    button(root, 'Other tricks', menu).className = 'bare';
  }
  function menu() {
    const s = get();
    const root = sheet('Behind the walls', '');
    const rival = rivals().length > 0;
    root.insertAdjacentHTML(
      'beforeend',
      '<p>' +
        (!rival
          ? 'Practice the puzzles and spot the false gate.'
          : s.charges.length
            ? s.charges.length +
              (s.charges.length === 1 ? ' trick' : ' tricks') +
              ' in hand. Choose a deception.'
            : 'Master a wing or restore the broken seal to gain a trick.') +
        '</p>',
    );
    if (rival && s.charges.length) {
      const list = document.createElement('div');
      list.className = 'cards';
      root.append(list);
      for (const kind of ['turn', 'double', 'forge']) {
        const b = button(list, tricks[kind][0], () => cast(kind));
        b.className = 'spell ' + kind;
      }
    }
    button(root, 'Call a bluff', expose).className = 'primary';
    if (s.seal) button(root, s.seal.solved ? 'Show seal to a friend' : 'Broken seal', seal).className = 'bare';
  }
  function seal() {
    if (!get()?.seal) return;
    show('sealChoices', !get().seal.solved);
    write(
      'sealGuess',
      get().seal.solved
        ? 'Your guess is in. Help a friend line up their half.'
        : 'One guess for a trick and a hint.',
    );
    full = false;
    sealStamp = '';
    show('sheet', false);
    show('sealPanel', true);
    $('sealSize').value = 100;
    paintSeal();
  }
  function paintSeal() {
    if ($('sealPanel').hidden) return;
    const s = get(),
      clue = s?.seal;
    if (!clue) return close();
    const side = full || clue.side === 'both' ? 'both' : clue.side;
    write(
      'sealHint',
      side === 'both'
        ? 'Identify the engraving to learn a gate secret.'
        : 'Hold this phone on the ' + side + '. Match the gold rings with a friend’s other half.',
    );
    show('whole', clue.canReveal && side !== 'both');
    show('sealScale', side !== 'both');
    const canvas = $('sealArt'),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    const stamp = [w, h, side, clue.symbol, $('sealSize').value].join('/');
    if (stamp === sealStamp || !w || !h) return;
    sealStamp = stamp;
    const d = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = '#031317';
    ctx.fillRect(0, 0, w, h);
    const scale = side === 'both' ? 1 : Number($('sealSize').value) / 100;
    ctx.translate(0, (h * (1 - scale)) / 2);
    drawSeal(ctx, w, h * scale, side, clue.symbol);
  }
  $('whole').onclick = () => {
    full = true;
    paintSeal();
  };
  $('seal').onclick = seal;
  $('leaveSeal').onclick = close;
  for (const symbol of ['eye', 'hourglass', 'moth', 'crown'])
    button($('sealChoices'), symbol[0].toUpperCase() + symbol.slice(1), () => sendClose({ t: 'seal', symbol }));
  $('forge').onclick = menu;
  $('stageGate').onclick = () => cast('exit');
  return { sync, draw, paintSeal, close, pick };
}
