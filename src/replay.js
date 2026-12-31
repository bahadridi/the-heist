import { decks, ramps, span, routes } from './rules.js';
// Client-side movement history, capped at ~8 minutes. Only the server knows
// what the actors were really doing until it releases the final log.
const track = [];
export function record(state) {
  if (state.phase !== 'play') return;
  const last = track.at(-1);
  if (last?.t === state.elapsed) return;
  if (last?.t > state.elapsed) track.length = 0;
  track.push({ t: state.elapsed, actors: state.players.map(({ p }) => [p[0], p[2]]) });
  if (track.length > 480) track.shift();
}
export function resetFilm() {
  track.length = 0;
}
export function replay(canvas, state, now) {
  if (!track.length) return;
  const W = canvas.width,
    H = canvas.height,
    c = canvas.getContext('2d');
  const len = track.length;
  const index = Math.min(len - 1, ((Math.max(0, now) % 17500) / 15000) * len);
  const k = Math.floor(index),
    frac = index - k;
  const rect = (x, z, w, h) => {
    c.fillRect(x, z, w, h);
    c.strokeRect(x, z, w, h);
  };
  c.clearRect(0, 0, W, H);
  c.save();
  c.translate(W / 2, H * 0.666);
  c.scale(W / 52, H / 43);
  c.lineWidth = 0.18;
  c.fillStyle = '#132725';
  c.strokeStyle = '#ae9258';
  for (const [a, b, n, s] of [
    ...decks,
    ...ramps,
    ...(routes[state.variant] || []),
    ...(state.open ? [span] : []),
  ])
    rect(a, n, b - a, s - n);
  c.fillStyle = '#f9c875';
  c.fillRect((state.gate || 0) - 1.5, -24, 3, 0.7);
  c.font = '1.8px Georgia';
  c.textAlign = 'center';
  c.fillStyle = '#edcf91';
  c.fillText('Library', -16, -3);
  c.fillText('Dollhouse', 0, 4);
  c.fillText('Gallery', 0, -16);
  c.fillText('Mirrors', 16, -3);
  const project = (xy) => xy;
  state.players.forEach((p, i) => {
    c.beginPath();
    c.strokeStyle = p.color;
    c.lineWidth = 0.32;
    for (let j = Math.max(0, k - 12); j <= k; j++) c.lineTo(...project(track[j].actors[i]));
    const [x, z] = project(track[k].actors[i]),
      [nx, nz] = project(track[Math.min(len - 1, k + 1)].actors[i]);
    const a = x + (nx - x) * frac,
      b = z + (nz - z) * frac;
    c.lineTo(a, b);
    c.stroke();
    c.beginPath();
    c.arc(a, b, 0.83, 0, Math.PI * 2);
    c.fillStyle = p.color;
    c.fill();
    c.strokeStyle = '#ffefdd';
    c.lineWidth = 0.13;
    c.stroke();
    c.font = 'bold 1.46px sans-serif';
    c.fillStyle = 'white';
    c.strokeStyle = '#061015';
    c.lineWidth = 0.4;
    const label = p.name.slice(0, 11);
    c.strokeText(label, a, b - 1.4);
    c.fillText(label, a, b - 1.4);
  });
  c.restore();
  c.fillStyle = '#f5c783';
  c.fillRect(0, H - 3, (W * (index + 1)) / len, 3);
}
