// Checks the house plan, then lets rival bots play whole matches at speed.
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import * as W from '../src/shared.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const all = W.solids([]), inside = (p, r = 0.12) => all.filter((b) => !b.rail && p[0] > b.x0 - r && p[0] < b.x1 + r && p[1] > b.y0 && p[1] < b.y1 && p[2] > b.z0 - r && p[2] < b.z1 + r);
const base = { spot: {}, paint: 0, paintAt: 0, door: 0 };
for (const e of W.EYES) e.spots.forEach((s, i) => {
  const night = { ...base, spot: Object.fromEntries(W.EYES.map((q) => [q.id, q.id === e.id ? i : (i + 1) % 3])) }, f = W.fwd(s.yaw, s.pitch), a = W.aim(night, [], s.eye, f);
  ok(!inside(s.eye).length && a.near === 1 && a.id === e.id, `${e.id} spot ${i + 1}: camera is free and lines up`);
  const seen = e.homes.filter((h) => !all.some((b) => !b.rail && b.mat !== 'chandelier' && W.hits(b, s.eye, h.p.map((v, j) => v + (s.eye[j] - v) * 0.04)))).length;
  ok(seen >= e.homes.length * 0.7, `${e.id} spot ${i + 1}: ${seen}/${e.homes.length} pieces in view`);
});
W.SPOTS.forEach((s, i) => { const free = [-1, -0.5, 0, 0.5, 1].filter((o) => { const a = s.open + o * (s.wide || 0.75), c = [s.at[0] + Math.sin(a) * 2.6, s.at[1] + 1.8, s.at[2] + Math.cos(a) * 2.6]; return !inside(c).length && !W.blockedView(c, [s.at[0], s.at[1] + 1.35, s.at[2]]); }).length; ok(free === 5, `mask place ${i + 1} (${s.room}) can be looked at`); });
for (const [a, b] of W.links) { const p = W.nodes[a], q = W.nodes[b]; if (W.blockedView([p[0], p[1] + 1.2, p[2]], [q[0], q[1] + 1.2, q[2]])) ok(false, `path ${a}-${b} goes through a wall`); }
ok(W.SPOTS.every((s) => !s.node || W.route('c0', s.node)), 'every reachable mask has a path');
W.INK.forEach((q, i) => { const plan = { ink: i, msg: 0, stop: 0 }; ok(!inside(q.eye).length && W.clueView(plan, 0, {}, 'ink', q.eye, q.f) === 1, `broken writing ${i + 1} can be read`); });
W.MESSAGE.forEach((m, i) => { const c = [0.5, 1.9, 13.6], im = [m[0], m[1], 2 * W.MIRROR.z - m[2]], d = im.map((v, j) => v - c[j]), n = Math.hypot(...d); ok(W.clueView({ msg: i }, 0, {}, 'mirror', c, d.map((v) => v / n)) === 1, `mirror message ${i + 1} can be read`); ok(!W.clueView({ msg: i }, 0, { mir: true }, 'mirror', c, d.map((v) => v / n)), `mirror message ${i + 1} is hidden in the dark`); });
let good = 0; for (let i = 0; i < 400; i++) { const n = W.makeNight(Math.random), t = n.looks[n.real]; if (new Set(n.looks.map(String)).size === 6 && [0, 1, 2].every((k) => n.traits.filter((q) => q === k).length === 2) && n.looks.filter((l) => l.every((v, k) => v === t[k])).length === 1) good++; } ok(good === 400, 'every night has exactly one answer');
let erase = 0; for (const l of [1, 2, 3]) for (let k = 0; k < 4; k++) for (let u = -9; u <= 9; u += 0.5) { const [x, z] = W.turn(k, u, -9.6), c = [x, W.LV[l] + 1.9, z]; for (const t of W.traps) { const d = t.at.map((v, i) => v - c[i]), n = Math.hypot(...d); const a = W.aim({ ...base, spot: { east: 0, west: 0, wall: 0, shelf: 0 } }, [], c, d.map((v) => v / n)); if (a.kind === 'erase' && a.id === t.id) erase++; } }
ok(erase > 60, `${erase} places on the balconies can erase a floor`);

const PORT = 8300 + process.pid % 500, srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, FAST: 8 }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => srv.stdout.once('data', r));
const match = (n) => new Promise((done) => {
  const ws = new WebSocket(`ws://localhost:${PORT}`), log = { nights: [], news: [], worst: 0 }; let seen = 0, last = -1, me;
  ws.on('open', () => ws.send(JSON.stringify({ t: 'join', create: true, name: 'Watcher' })));
  ws.on('message', (raw) => { const m = JSON.parse(raw); if (m.t === 'you') { me = m.id; for (let i = 0; i < 3; i++) ws.send('{"t":"bot","n":1}'); ws.send('{"t":"start"}'); ws.send('{bad'); return; } if (m.t !== 's') return;
    for (const w of m.news) if (w.id > seen) { seen = w.id; log.news.push(w.text); }
    for (const p of m.players) if (p.bot && (p.p.some((v) => !Number.isFinite(v)) || p.p[1] < -0.2)) log.worst++;
    if (m.phase === 'over' && last !== m.night) { last = m.night; log.nights.push(m.winner ? 'escape' : 'sunrise'); log.twists = (log.twists || 0) + m.report.clues.reduce((a, c) => a + c.twists.length, 0); if (m.plan.real !== undefined) log.leak = true; }
    if (m.phase === 'final' || (log.nights.length && process.env.QUICK)) { ws.close(); done(log); } });
  setTimeout(() => done({ ...log, late: true }), 48000);
});
const games = await Promise.all([1, 2, 3, 4, 5, 6].map(match)); srv.kill();
const nights = games.flatMap((g) => g.nights), news = games.flatMap((g) => g.news), count = (w) => news.filter((t) => t.includes(w)).length;
console.log('nights:', nights.join(', ')); console.log('took', count('took a mask'), '| knocked', count('knocked'), '| twisted', games.reduce((a, g) => a + (g.twists || 0), 0), '| doors', count('slammed'), '| dark', count('went dark'), '| fakes taken out', count('took out a fake'));
ok(nights.length >= 4, 'nights finish'); ok(nights.includes('escape'), 'someone can escape'); ok(games.every((g) => !g.worst), 'nobody leaves the world'); ok(!games.some((g) => g.leak), 'the answer stays on the server');
process.exit(bad ? 1 : 0);
