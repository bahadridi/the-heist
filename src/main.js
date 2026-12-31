import { record, replay, resetFilm } from './replay.js';
import { drawGhost } from './ghost.js';
import { createWorld } from './world.js';
import { createModel } from './model.js';
import { drawDoor } from './door.js';
import { drawTrial, hints } from './trials.js';
import { spots, wings, near, decks, ramps, span } from './rules.js';

const $ = (id) => document.getElementById(id);
const show = (id, yes) => {
  $(id).hidden = !yes;
};
const write = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const player = (id) => state?.players.find((p) => p.id === id);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const titles = {
  library: 'The borrowed key',
  gallery: 'The scattered eye',
  mirror: 'Behind the glass',
  model: 'The last trick',
  door: 'The painted door',
};
const parts = ['Lamp', 'Balcony', 'Staircase'];
const actions = {
  library: 'Study the key',
  gallery: 'Study the painting',
  mirror: 'Look behind the glass',
  model: 'Lift the roof',
  exit: 'Escape',
  door: 'Try a shortcut',
  passWest: 'Cross to mirrors',
  passSouth: 'Cross to library',
};
let state,
  world,
  model,
  ws,
  join,
  toastTimer,
  online = false,
  here,
  pose,
  invite,
  attempt = 0;
let values = [],
  lastDrag = 0,
  part = 0,
  proof = null,
  proofTime = 0,
  proofSeen = false,
  localUntil = 0;
const input = { x: 0, z: 0, dx: 0, dy: 0, jump: false, turn: 0, freeze: true, warp: null };
const keys = new Set();
let stickX = 0,
  stickY = 0;
const codeInURL = new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 4);
let joining = !!codeInURL;
const setMode = () => {
  show('codeField', joining);
  $('room').required = joining;
  write('enter', joining ? 'Join room' : 'Create a room');
  write('switch', joining ? 'Create a new room' : 'Join with a code');
};
$('room').value = codeInURL || '';
setMode();
$('switch').onclick = () => {
  joining = !joining;
  setMode();
};
function toast(text, ms = 3100) {
  clearTimeout(toastTimer);
  write('toast', text);
  show('toast', true);
  toastTimer = setTimeout(() => show('toast', false), ms);
}
// Short physical cues, generated locally after a gesture.
let sound = true,
  ac;
function wake() {
  if (!sound) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch {}
}
function cue(freq = 370, duration = 0.23) {
  if (!ac || !sound) return;
  const t = ac.currentTime;
  for (const [ratio, gain] of [
    [1, 0.07],
    [2.67, 0.02],
  ]) {
    const osc = ac.createOscillator(),
      amp = ac.createGain();
    osc.frequency.value = freq * ratio;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.007);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(t + duration + 0.01);
  }
}
document.addEventListener('pointerdown', wake, { once: true });
$('sound').onclick = () => {
  sound = !sound;
  wake();
  cue();
  write('sound', sound ? 'Sound on' : 'Sound off');
};
function send(m) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(m));
}
function leave() {
  send({ t: 'leave' });
  if (ws) ws.onclose = null;
  ws?.close();
  sessionStorage.removeItem('houseSeat');
  location.replace(location.pathname);
}
for (const el of document.querySelectorAll('.leave')) el.onclick = leave;
function connect() {
  if (!join) return;
  const sock = (ws = new WebSocket(location.origin.replace(/^http/, 'ws')));
  sock.onopen = () => {
    if (sock === ws) send(join);
  };
  sock.onmessage = (e) => {
    if (sock !== ws) return;
    const m = JSON.parse(e.data);
    if (m.t === 'you') {
      online = true;
      attempt = 0;
      show('link', false);
      join.token = m.token;
      join.code = m.code;
      sessionStorage.setItem('houseSeat', JSON.stringify(join));
      history.replaceState(null, '', '?room=' + encodeURIComponent(m.code));
    } else if (m.t === 'error') {
      sessionStorage.removeItem('houseSeat');
      join = null;
      online = false;
      sock.close();
      $('enter').disabled = false;
      show('link', false);
      state = null;
      syncScreens();
      toast(m.text, 4800);
    } else if (m.t === 's') receive(m);
    else if (m.t === 'warp') input.warp = m.p;
    else if (m.t === 'note') toast(m.text);
  };
  sock.onclose = (e) => {
    if (sock !== ws || !join) return;
    online = false;
    if (e.code === 4001) {
      join = null;
      sessionStorage.removeItem('houseSeat');
      state = null;
      syncScreens();
      $('enter').disabled = false;
      show('link', false);
      toast('This seat is active in another tab.');
      return;
    }
    show('link', true);
    setTimeout(connect, Math.min(5000, 500 * 2 ** attempt++));
  };
}
$('entry').onsubmit = (e) => {
  e.preventDefault();
  if (!world) return toast('The house is still loading.');
  const name = $('name').value.trim(),
    code = joining ? $('room').value.trim().toUpperCase() : '';
  if (!name) return toast('Choose a name first.');
  if (joining && code.length !== 4) return toast('Enter the four-character code.');
  localStorage.setItem('houseName', name);
  join = { t: 'join', name, code };
  $('enter').disabled = true;
  wake();
  connect();
};
$('start').onclick = $('again').onclick = () => send({ t: 'start' });
$('lobby').onclick = () => send({ t: 'lobby' });
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(invite);
    toast('Invite link copied.');
  } catch {
    prompt('Share this link', invite);
  }
};
async function loadInvite(code) {
  invite = location.href;
  try {
    const data = await fetch('/qr?room=' + encodeURIComponent(code)).then((r) => r.json());
    invite = data.link;
    $('qr').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg);
  } catch {
    toast('Share the room code to invite friends.');
  }
}
function syncScreens() {
  const phase = state?.phase,
    play = phase === 'play',
    watch = play && state.watch > 0;
  show('welcome', !phase);
  show('veil', !phase);
  show('party', phase === 'lobby');
  show('results', phase === 'over');
  show('hud', play && !state.panel && !watch);
  show('focus', play && state.panel);
  show('watch', watch);
  show('back', !watch);
  show('tools', !watch);
  show('sound', !phase);
  if (!play || watch || state.panel) show('sheet', false);
  if (!play) show('relay', false);
  if (phase === 'over') {
    const names = state.winners.map((id) => player(id)?.name).join(' & ');
    write('victor', names + ' escaped');
    write('elapsed', formatTime(state.elapsed) + ' in the house');
    $('events').replaceChildren(
      ...state.log.map((t) => {
        const d = document.createElement('div');
        d.textContent = t;
        return d;
      }),
    );
  }
}
function formatTime(s) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function receive(next) {
  const prev = state;
  state = next;
  if (prev?.phase !== 'play' && next.phase === 'play') resetFilm();
  record(next);
  if (next.phase === 'over' && prev?.phase !== 'over') finishTime = performance.now();
  const changed = prev?.phase !== state.phase,
    switched = prev?.panel !== state.panel || prev?.view !== state.view;
  const host = state.me === state.host;
  if (changed || switched) {
    syncScreens();
    resetMotion();
    proof = null;
    proofSeen = false;
    localUntil = 0;
    if (changed && state.phase === 'lobby') {
      loadInvite(state.code);
      write('code', state.code);
    }
    if (changed && state.phase === 'play') {
      cue(174, 0.8);
      toast('Library left · Mirrors right · Take either staircase up to the gallery.', 4200);
    }
    if (changed && state.phase === 'over') {
      cue(820, 1.5);
      show('toast', false);
    }
    if (state.panel) {
      write('back', state.panel === 'door' ? 'Walk away' : 'Back');
      write('title', titles[state.panel]);
      cue(315);
      show('model', state.panel === 'model');
      show('trial', state.panel !== 'model');
      show('adjust', state.panel === 'model');
      show('doorActions', state.panel === 'door');
      part = Math.max(0, state.locks.indexOf(false));
      if (state.panel === 'door') doorMenu();
      else if (wings.includes(state.panel))
        write(
          'hint',
          hints[state.panel] + (state.assist ? ' Drag vertically.' : ' Drag in two directions, then release.'),
        );
    }
  }
  if (state.phase === 'lobby') {
    const stamp = JSON.stringify(state.players.map((p) => [p.id, p.name, p.online, p.color])) + state.host;
    if (stamp !== $('guests').dataset.stamp) {
      $('guests').dataset.stamp = stamp;
      $('guests').replaceChildren(
        ...state.players.map((p) => {
          const div = document.createElement('div'),
            i = document.createElement('i');
          i.style.background = p.color;
          div.append(i, p.name + (p.id === state.me ? ' (you)' : '') + (p.online ? '' : ' · away'));
          return div;
        }),
      );
    }
    show('start', host);
    const solo = state.players.filter((p) => p.online).length === 1;
    write('start', solo ? 'Practice alone' : 'Enter the house');
    write(
      'waiting',
      !host
        ? 'Waiting for ' + player(state.host)?.name + ' to start.'
        : solo
          ? 'Invite friends with the QR code or try a solo run.'
          : 'Find two tricks and build your exit. First through wins.',
    );
    return;
  }
  if (state.phase === 'over') {
    show('again', host);
    show('lobby', host);
    return;
  }
  if (state.watch > 0)
    write('watching', player(state.view)?.name + '’s eyes · ' + Math.ceil(state.watch) + 's');
  if (state.panel) {
    if (state.watch || performance.now() > localUntil || switched) values = [...state.values];
    state.locks.forEach((locked, i) => {
      if (locked) values[i] = state.targets[i];
    });
    if (state.panel === 'model') {
      if (state.locks[part]) part = Math.max(0, state.locks.indexOf(false));
      write('piece', parts[part] + '  ›');
      write(
        'hint',
        'Drag the pieces to build an arch. ' + state.locks.filter(Boolean).length + ' of 3 aligned.',
      );
    }
  }
  if (
    prev &&
    state.phase === prev.phase &&
    (next.solved.length > prev.solved.length ||
      (next.exit && !prev.exit) ||
      (!switched && next.locks.some((v, i) => v && !prev.locks[i])))
  ) {
    cue(620, 0.7);
    navigator.vibrate?.(28);
  }
  write(
    'goal',
    state.exit
      ? 'Cross the skybridge'
      : state.solved.length >= 2
        ? 'Open the dollhouse'
        : 'Solve two wings · ' + state.solved.length + '/2',
  );
  show('forge', !!state.charges.length && state.players.some((p) => p.id !== state.me && p.online));
  write('forge', 'Forge · ' + state.charges.length);
}
$('stop').onclick = () => send({ t: 'unwatch' });
$('back').onclick = () => send({ t: 'close' });
function button(parent, label, click) {
  const el = document.createElement('button');
  el.textContent = label;
  el.onclick = click;
  parent.append(el);
  return el;
}
function sheet(title, html) {
  resetMotion();
  write('sheetTitle', title);
  $('content').innerHTML = html;
  show('sheet', true);
  return $('content');
}
$('dismiss').onclick = () => show('sheet', false);
$('help').onclick = () => {
  const root = sheet(
    'The rules',
    `
 <p><strong>1. Learn two tricks.</strong> Walk into any two wings. Use the glowing mark, drag the image into alignment, then release. Check the map by tapping your objective.</p>
 <p><strong>2. Lie or investigate.</strong> Forge a shortcut for a friend. A real painted door solves half a trick. Inspect a fake to catch its maker and borrow their eyes for 10 seconds. Fooling or catching earns one free dollhouse alignment per game.</p>
 <p><strong>The travelling ghost.</strong> The first guest sees a key or a rose. Guess right for an extra forgery. A wrong guess rewards the witness.</p>
 <p><strong>3. Build your way out.</strong> Return to the south terrace. Line up the lamp, balcony and stairs in the model. Escape through the north arch before your friends.</p>
 <p>Move with your left thumb or WASD. Drag to look. Use E to interact, Space to jump and M for the map. Arrow keys also adjust puzzles.</p>`,
  );
  button(root, sound ? 'Mute effects' : 'Enable sound', () => {
    $('sound').click();
    $('help').click();
  });
  button(root, 'Leave game', leave);
};
$('map').onclick = () => {
  const root = sheet(
    'The Orrery',
    `<svg id="mapArt" viewBox="-248 -285 496 422">
 <g stroke="#daa95a" stroke-width="1.6">
 ${[...decks, ...ramps, ...(state.open ? [span] : [])]
   .map(
     ([a, b, n, z, y]) =>
       '<rect x="' +
       10 * a +
       '" y="' +
       10 * n +
       '" width="' +
       (b - a) * 10 +
       '" height="' +
       (z - n) * 10 +
       '" fill="' +
       (y === 3 ? '#543852' : y === 0 ? '#163738' : '#376970') +
       '"/>',
   )
   .join('')}
 </g>
 <g fill="#ffedce" text-anchor="middle" font-family="Georgia" font-size="22">
 <text y="-263">North exit</text><text x="-160" y="-25">Library</text>
 <text x="0" y="-163">Gallery</text><text x="160" y="-25">Mirrors</text>
 <text y="43">Dollhouse</text><text x="-65" y="-51" font-size="20">Painted door</text>
 <text x="0" y="-90" font-size="19">${state.open ? 'Skybridge' : 'Sky well'}</text>
 </g>
 ${Object.entries(spots)
   .map(([id, [x, , z]]) =>
     id.startsWith('pass') && !state.open
       ? ''
       : '<circle cx="' +
         x * 10 +
         '" cy="' +
         z * 10 +
         '" r="7" fill="' +
         (state.solved.includes(id) ? '#8fffe3' : '#d7a34b') +
         '"/>',
   )
   .join('')}
 <g transform="translate(${Math.max(-260, Math.min(260, pose.p[0] * 10))},${pose.p[2] * 10}) rotate(${(-pose.yaw * 180) / Math.PI})"><path d="M0 -16L10 9 0 5 -10 9Z" stroke="#002f37" stroke-width="2" fill="white"/></g></svg>
 <p>White arrow · you &nbsp; / &nbsp; Gold · stations</p>
 <p><strong>Tricks learned</strong> &nbsp; ${state.solved.map(cap).join(' · ') || 'None yet'}</p>
 <p>${state.bonus ? 'One free alignment earned. ' : ''}${state.exit ? 'Cross the skybridge to the north arch.' : state.solved.length >= 2 ? 'Open the dollhouse on the south terrace.' : 'Both side stairs lead to the upper gallery. The dollhouse opens the skybridge.'}</p>`,
  );
  button(root, 'How to play', () => $('help').click());
};
$('forge').onclick = () => {
  const root = sheet(
    'Behind the walls',
    '<p>Plant a false shortcut in a friend’s painted door, to the left of the dollhouse. Convince them to use it before it fades in 90 seconds.</p><p><strong>Choose a trick</strong></p>',
  );
  let trick = state.charges[0];
  const choices = state.charges.map((w) =>
    button(root, { gallery: 'Split seam', library: 'False scale', mirror: 'Mirror hinge' }[w], () => {
      trick = w;
      choices.forEach((b, i) => b.classList.toggle('chosen', state.charges[i] === w));
    }),
  );
  choices[0]?.classList.add('chosen');
  const line = document.createElement('p');
  line.textContent = 'Choose a guest to plant the forgery';
  root.append(line);
  for (const p of state.players.filter((p) => p.online && p.id !== state.me))
    button(root, p.name, () => {
      send({ t: 'forge', target: p.id, wing: trick });
      show('sheet', false);
    });
};
const tests = {
  library: ['Sidestep', 'Does the base slide off its threshold?'],
  gallery: ['Lens', 'Does the centre seam split?'],
  mirror: ['Dim lights', 'Do extra hinges appear on the right?'],
};
function doorMenu() {
  const bar = $('doorActions');
  bar.replaceChildren();
  const head = cap(state.offer.wing) + ' · ';
  write(
    'hint',
    head +
      (proof ? tests[proof][1] : 'Check for a fake or enter to skip half the trick. One try per discovery.'),
  );
  for (const w of wings) {
    const b = button(bar, tests[w][0], () => {
      proof = w;
      proofTime = performance.now();
      proofSeen = false;
      doorMenu();
    });
    b.classList.toggle('chosen', proof === w);
  }
  button(bar, 'Enter', () => send({ t: 'door', choice: 'enter' }));
  if (proof) {
    const b = button(bar, 'Expose', () => send({ t: 'door', choice: 'expose', flaw: proof }));
    b.disabled = !proofSeen;
    b.id = 'expose';
  }
}
function change(release) {
  if (state.watch || !state.panel) return;
  const now = performance.now();
  localUntil = now + (release ? 200 : 900);
  if (!release && now - lastDrag < 48) return;
  lastDrag = now;
  send({ t: 'drag', values, release });
}
function changePiece(i, v, release) {
  if (state?.panel !== 'model' || state.watch || state.locks[i]) return;
  part = i;
  values[i] = clamp(v);
  change(release);
}
$('prev').onclick = () => changePiece(part, values[part] - 0.04, true);
$('next').onclick = () => changePiece(part, values[part] + 0.04, true);
$('piece').onclick = () => {
  for (let i = 1; i <= 3; i++)
    if (!state.locks[(part + i) % 3]) {
      part = (part + i) % 3;
      break;
    }
};
function pointerPad(id, begin, move, end) {
  const el = $(id);
  let pointer = null,
    x = 0,
    y = 0;
  el.onpointerdown = (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    x = e.clientX;
    y = e.clientY;
    begin(e);
  };
  el.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    move(e, e.clientX - x, e.clientY - y);
    x = e.clientX;
    y = e.clientY;
  };
  el.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) {
      pointer = null;
      end();
    }
  };
}
function joystick(e) {
  const b = $('stick').getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2;
  const len = Math.max(38, Math.hypot(x, y));
  stickX = x / len;
  stickY = -y / len;
  $('stick').firstElementChild.style.transform = 'translate(' + stickX * 38 + 'px,' + -stickY * 38 + 'px)';
}
function rest() {
  stickX = stickY = 0;
  $('stick').firstElementChild.style.transform = '';
}
function resetMotion() {
  rest();
  keys.clear();
  input.dx = input.dy = input.turn = 0;
  input.jump = false;
}
pointerPad('stick', joystick, joystick, rest);
pointerPad(
  'look',
  () => {},
  (_, dx, dy) => {
    input.dx += dx;
    input.dy += dy;
  },
  () => {},
);
pointerPad(
  'trial',
  () => {},
  (_, dx, dy) => {
    if (!wings.includes(state?.panel) || state.watch) return;
    const size = Math.max(150, Math.min($('trial').clientWidth, $('trial').clientHeight) * 0.75);
    if (!state.assist) values[0] = clamp(values[0] + dx / size);
    values[1] = clamp(values[1] + dy / size);
    change(false);
  },
  () => {
    if (wings.includes(state?.panel)) change(true);
  },
);
$('jump').onpointerdown = () => (input.jump = true);
function use() {
  if (!here || !pose || state?.panel || state?.watch || !$('sheet').hidden) return;
  send({ t: 'move', ...pose });
  send({ t: 'use', at: here });
}
$('use').onclick = use;
addEventListener('blur', resetMotion);
addEventListener('keydown', (e) => {
  if (state?.phase !== 'play' || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (!$('sheet').hidden) show('sheet', false);
    else if (state.watch) send({ t: 'unwatch' });
    else if (state.panel) send({ t: 'close' });
    else $('help').click();
    return;
  }
  if (state.watch) return;
  if (k === 'm' && !state.panel && !e.repeat) {
    if ($('sheet').hidden) $('map').click();
    else show('sheet', false);
    return;
  }
  if (!$('sheet').hidden) return;
  if (state.panel) {
    if (!k.startsWith('arrow') || state.panel === 'door') return;
    e.preventDefault();
    const idx = k === 'arrowleft' || k === 'arrowright' ? 0 : 1;
    const d = k === 'arrowleft' || k === 'arrowup' ? -0.035 : 0.035;
    if (state.panel === 'model') changePiece(part, values[part] + d, true);
    else if (!state.assist || idx) {
      values[idx] = clamp(values[idx] + d);
      change(true);
    }
    return;
  }
  if (k === ' ') {
    e.preventDefault();
    if (!e.repeat) input.jump = true;
  }
  if (!e.repeat && k === 'e') use();
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
const apparition = $('apparition');
const ghostCtx = apparition.getContext('2d');
let wasGhost = false;
for (const item of ['key', 'rose']) $(item).onclick = () => send({ t: 'guess', item });
function haunt(now) {
  const g = state?.ghost;
  const active = g && g.progress >= 0 && g.progress <= 1;
  show('apparition', active);
  if (active) {
    const w = apparition.clientWidth,
      h = apparition.clientHeight,
      r = Math.min(1.6, devicePixelRatio);
    if (apparition.width !== Math.round(w * r) || apparition.height !== Math.round(h * r)) {
      apparition.width = Math.round(w * r);
      apparition.height = Math.round(h * r);
    }
    ghostCtx.setTransform(r, 0, 0, r, 0, 0);
    ghostCtx.clearRect(0, 0, w, h);
    ghostCtx.save();
    drawGhost(ghostCtx, w, h, g.progress, g.item, now / 1000);
    ghostCtx.restore();
    if (!wasGhost) cue(920, 0.95);
  }
  wasGhost = active;
  show('relay', g && (g.canGuess || g.item) && !state.watch && $('sheet').hidden);
  if (g) {
    write(
      'whisper',
      g.item
        ? 'You saw the ' + g.item + '. Make them guess wrong!'
        : 'Ask ' + player(g.witness)?.name + ' what the ghost held · ' + g.left + 's',
    );
    show('key', g.canGuess);
    show('rose', g.canGuess);
  }
}
const ctx = $('trial').getContext('2d');
function focused(dt, now) {
  if (state.panel === 'model') {
    model ??= createModel($('model'), changePiece);
    model.frame(dt, {
      values,
      targets: state.targets,
      locks: state.locks,
      players: state.players,
      readonly: !!state.watch,
    });
    return;
  }
  const c = $('trial'),
    w = c.clientWidth,
    h = c.clientHeight,
    r = Math.min(2, devicePixelRatio);
  if (!w || !h) return;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) {
    c.width = Math.round(w * r);
    c.height = Math.round(h * r);
  }
  ctx.setTransform(r, 0, 0, r, 0, 0);
  ctx.save();
  if (state.panel === 'door') {
    const k = proof ? clamp((now - proofTime) / 1700) : 0;
    drawDoor(ctx, w, h, state.offer, proof, k, now / 1000);
    if (k === 1 && !proofSeen) {
      proofSeen = true;
      if ($('expose')) $('expose').disabled = false;
    }
  } else {
    drawTrial(ctx, w, h, state.panel, values, state.targets, now / 1000);
    if (values.every((v, i) => Math.abs(v - state.targets[i]) <= 0.055)) {
      ctx.strokeStyle = '#92ffd9';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      if (!state.watch) write('hint', 'Aligned · release to reveal the mechanism');
    } else if (!state.watch && $('hint').textContent.startsWith('Aligned'))
      write('hint', hints[state.panel] + ' Drag, then release.');
  }
  ctx.restore();
}
let last = 0,
  lastMove = -100,
  finishTime = 0,
  backgroundTime = -500;
function frame(now) {
  haunt(now);
  const dt = Math.min(0.09, (now - last) / 1000 || 0.016);
  last = now;
  const play = state?.phase === 'play';
  if (state?.phase === 'over') replay($('film'), state, now - finishTime);
  if (!play && now - backgroundTime < 125) {
    requestAnimationFrame(frame);
    return;
  }
  backgroundTime = now;
  if (play && state.panel) focused(dt, now);
  else {
    input.x = stickX + Number(keys.has('d')) - Number(keys.has('a'));
    input.z = stickY + Number(keys.has('w')) - Number(keys.has('s'));
    input.turn = dt * 2.3 * (Number(keys.has('arrowright')) - Number(keys.has('arrowleft')));
    input.dy += dt * 290 * (Number(keys.has('arrowdown')) - Number(keys.has('arrowup')));
    input.freeze = !play || !online || !!state.watch || !$('sheet').hidden;
    pose = world.frame(dt, state, input);
    input.dx = input.dy = 0;
    input.jump = false;
    input.warp = null;
    if (play && !state.watch) {
      if (online && now - lastMove >= 50) {
        send({ t: 'move', ...pose });
        lastMove = now;
      }
      here = Object.keys(spots).find(
        (at) =>
          near(pose.p, at) &&
          !state.solved.includes(at) &&
          (!at.startsWith('pass') || state.open) &&
          (at !== 'door' || state.doorReady) &&
          (at !== 'model' || (state.solved.length >= 2 && !state.exit)) &&
          (at !== 'exit' || state.exit),
      );
      show('use', !!here);
      if (here) write('use', actions[here] + (matchMedia('(pointer:fine)').matches ? ' · E' : ''));
    }
  }
  requestAnimationFrame(frame);
}
try {
  world = createWorld($('world'));
  $('name').value = localStorage.getItem('houseName') || '';
  const saved = JSON.parse(sessionStorage.getItem('houseSeat') || 'null');
  if (saved && codeInURL === saved.code) {
    join = saved;
    $('enter').disabled = true;
    connect();
  }
  requestAnimationFrame(frame);
} catch (err) {
  console.error(err);
  toast('The house needs WebGL 2. Enable hardware acceleration or use another browser.', 60000);
}
