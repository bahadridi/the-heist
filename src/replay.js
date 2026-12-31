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
  c.translate(W / 2, H * 0.4);
  c.scale(W / 61, H / 42);
  c.lineWidth = 0.18;
  c.fillStyle = '#132725';
  c.strokeStyle = '#ae9258';
  rect(-11, -11, 22, 22);
  rect(-26, -8, 15, 16);
  rect(11, -9, 15, 18);
  rect(-7, 11, 14, 12);
  c.fillStyle = '#f9c875';
  c.fillRect(-1.5, -11, 3, 0.7);
  c.fillStyle = '#79decd';
  c.fillRect(-8, -5, 2, 0.4);
  c.font = '1.85px Georgia';
  c.textAlign = 'center';
  c.fillStyle = '#edcf91';
  c.fillText('Library', -18, -4);
  c.fillText('Hall', 0, -5);
  c.fillText('Gallery', 18, -4);
  c.fillText('Mirrors', 0, 20);
  const project = ([x, z]) => [Math.min(26, x), z];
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
