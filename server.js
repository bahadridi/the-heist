import http from 'node:http';
import os from 'node:os';
import { randomUUID, randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import * as W from './src/shared.js';

const { RULE, LV } = W, PORT = Number(process.env.PORT || 8125), FAST = Number(process.env.FAST || 1);
const t0 = Date.now(), clock = () => (Date.now() - t0) / 1000 * FAST;
const COLORS = ['#d8344a', '#1fb5a8', '#e9a52b', '#8d63e8', '#e8e2d2', '#5fae3c'], NAMES = ['Vesper', 'Marlowe', 'Sable', 'Quill', 'Onyx'];
const rooms = new Map(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function lan() {
  const all = Object.entries(os.networkInterfaces()).flatMap(([n, l]) => l.filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ n, a: a.address })));
  return (all.find((a) => /wi-?fi|wlan/i.test(a.n)) || all.find((a) => !/vEthernet|WSL|docker|virtual/i.test(a.n)) || { a: 'localhost' }).a;
}
const server = http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/qr') { const host = String(q.headers.host || ''), home = !host || /^(localhost|127\.|\[::1\])/.test(host), base = home ? `http://${lan()}:${PORT}` : `${String(q.headers['x-forwarded-proto'] || 'http').split(',')[0] === 'https' ? 'https' : 'http'}://${host}`, link = `${base}/?room=${encodeURIComponent((u.searchParams.get('room') || '').slice(0, 4))}`; s.writeHead(200, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ link, svg: await QRCode.toString(link, { type: 'svg', margin: 1 }) })); }
  if (u.pathname !== '/') { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); s.end(readFileSync(new URL('./heist.html', import.meta.url)));
});

// ---- a night ----
const say = (r, text, who, big) => { r.news.push({ id: ++r.newsId, text, who, big }); if (r.news.length > 6) r.news.shift(); };
const live = (r) => r.players.filter((p) => p.ws || p.bot), name = (r, id) => r.players.find((p) => p.id === id)?.name || 'Someone';
function placeKey(r, i) { r.keyAt = i; r.key = { p: [...W.KEYAT[i]], s: W.KEYSIZE, by: null }; r.key.p[1] += r.key.s / 2; }
function startNight(r, n) {
  Object.assign(r, { phase: 'play', night: n, ends: clock() + RULE.night, acts: [], plan: W.makeNight(Math.random), winner: null, ropeSaid: false, ghosts: [], lamp: 0, believed: [], report: null });
  if (r.plan.stop === 0) r.lamp = 4; placeKey(r, r.plan.key); const truth = r.plan.looks[r.plan.real];
  r.clues = Object.fromEntries(W.CLUES.map((id, i) => { const trait = r.plan.traits[i]; return [id, { id, trait, truth: truth[trait], value: truth[trait], flaw: null, liar: null, found: [], twists: [] }]; }));
  r.masks = r.plan.masks.map((m, i) => ({ id: i, look: r.plan.looks[i], p: [...W.SPOTS[m.at].at], node: W.SPOTS[m.at].node, ang: m.ang, by: null, stand: true, real: i === r.plan.real }));
  r.players.forEach((p, i) => { Object.assign(p, { p: [...W.SPAWN[i % 6]], yaw: 0, cool: 0, shoveAt: 0, stun: 0, safe: clock() + 6, climb: 0, fakes: {}, notes: {}, noteN: 0, at: null, twists: RULE.twists, trickAt: 0, hide: null, doubled: false, job: null, work: 0, pick: null, jump: (p.jump || 0) + 1, path: [], plan: null, think: clock() + 0.5 + Math.random() * 2, node: null, fall: 0 }); });
}
function endNight(r, p) {
  r.phase = 'over'; r.winner = p?.id || null; r.next = clock() + 20;
  if (p) { p.points += RULE.win[r.night]; say(r, `${p.name} escaped with the real mask`, p.id); } else say(r, 'Sunrise. Nobody got out.');
  r.report = { look: r.plan.looks[r.plan.real], believed: r.believed, clues: W.CLUES.map((id) => { const c = r.clues[id]; return { id, trait: c.trait, truth: c.truth, value: c.value, found: c.found.map((q) => name(r, q)), twists: c.twists.map((q) => name(r, q)) }; }) };
}
// ---- clues ----
const isOpen = (r) => RULE.night - (r.ends - clock()) > RULE.rope, isDark = (r) => Object.fromEntries(r.acts.filter((a) => a.kind === 'dark').map((a) => [a.id, true]));
function find(r, p, id) {
  const c = r.clues[id]; if (!c) return; if (!c.found.includes(p.id)) c.found.push(p.id);
  if (c.liar === p.id) return; // your own lie never enters your notebook
  const k = !p.notes[id] || p.notes[id].value === c.value ? id : id + '+'; p.notes[k] = { trait: c.trait, value: c.value, flaw: c.flaw, liar: c.liar, n: ++p.noteN }; p.at = { id, until: clock() + 25, p: [...p.p] }; return k;
}
// Twisting a lie turns it back into the truth, and the flaw goes with it.
function twist(r, p, id) {
  const c = r.clues[id]; if (!c || p.twists < 1 || p.at?.id !== id || p.at.until < clock() || dist(p.p, p.at.p) > 9) return;
  p.twists--; p.at = null; c.value = 1 - c.value; c.twists.push(p.id); const lie = c.value !== c.truth; c.flaw = lie ? randomInt(4) : null; c.liar = lie ? p.id : null;
}
function trick(r, p) {
  if (p.trickAt > clock() || p.stun > clock() || p.hide !== null) return;
  const d = W.DOORS.find((q) => dist(q.at, p.p) < 2.6), room = W.roomAt(p.p); if (!d && room === 'hall') return;
  const kind = d ? 'door' : 'dark', id = d ? d.id : room; if (r.acts.some((a) => a.kind === kind && a.id === id)) return;
  p.trickAt = clock() + RULE.trick; r.acts.push({ kind, id, at: clock(), by: p.id, real: true, dur: RULE[kind] }); say(r, d ? `The ${d.name} door slammed shut` : `The ${W.DOORS.find((q) => q.id === room).name} went dark`);
}
function letGo(r, p) {
  const k = r.key; if (!k || k.by !== p.id) return; k.by = null;
  if (W.keyFits(k.p, k.s)) { k.done = clock() + 4; return find(r, p, 'key'); }
  k.p[0] = Math.max(-25.4, Math.min(-11.9, k.p[0])); k.p[2] = Math.max(-7, Math.min(7.4, k.p[2])); k.p[1] = Math.max(0, W.floorBelow(W.solids([]), k.p[0], k.p[1], k.p[2])) + k.s / 2;
}
const near = (p, q, d) => Math.hypot(p.p[0] - q[0], p.p[2] - q[2]) < d && Math.abs(p.p[1] - q[1]) < 2.4;
function use(r, p, m) {
  if (p.stun > clock() || p.hide !== null) return; const busy = carrying(r, p);
  if (r.key.by === p.id) return letGo(r, p);
  if (busy || m.k === 'mask' || !m.k) return busy ? drop(r, p) : take(r, p);
  if (m.k === 'key' && !r.key.by && !r.key.done && W.inLibrary(p.p) && dist(p.p, r.key.p) < 9) { r.key.by = p.id; return; }
  if (m.k === 'read' && m.id === 'loop' && p.p[0] > W.LOOP.end) return find(r, p, 'loop');
  if (m.k === 'read' && m.id === 'giant' && p.p[0] > 11.2 && p.p[2] > 17) return find(r, p, 'giant');
  if (m.k === 'lamp' && near(p, W.SHADE.rail, 3.6)) { r.lamp = (r.lamp + 1) % 5; return; }
  const f = m.k === 'frame' && W.FRAMES[m.id]; if (f && near(p, f.at, 2.2) && !r.players.some((o) => o.hide === m.id)) { p.hide = m.id; p.p = [...f.stand]; return; }
  if (m.k === 'double' && !p.doubled && p.p[2] > 19.5) { p.doubled = true; r.ghosts.push({ id: 'g' + p.id, of: p.id, color: p.color, name: p.name, p: [...p.p], yaw: p.yaw, until: clock() + 16, path: W.route('mir', ['3c2', '3c0', 'lib', '2c1'][randomInt(4)]), stun: 0 }); say(r, `${p.name} took a mask`, p.id); }
}
function pop(r, g) { r.ghosts = r.ghosts.filter((q) => q !== g); }
const carrying = (r, p) => r.masks.find((m) => m.by === p.id);
function drop(r, p, forced) {
  const m = carrying(r, p); if (!m) return;
  const f = W.floorBelow(W.solids(live2(r)), p.p[0], p.p[1] + 0.4, p.p[2]);
  Object.assign(m, { by: null, p: [p.p[0], Math.max(0, f), p.p[2]], stand: false, node: null }); p.climb = 0;
}
function take(r, p) {
  if (carrying(r, p) || p.stun > clock()) return;
  const m = r.masks.filter((q) => !q.by && Math.abs(q.p[1] - p.p[1]) < 1.6 && Math.hypot(q.p[0] - p.p[0], q.p[2] - p.p[2]) < RULE.take).sort((a, b) => dist(a.p, p.p) - dist(b.p, p.p))[0];
  if (!m) return;
  Object.assign(m, { by: p.id, stand: false }); say(r, `${p.name} took a mask`, p.id);
}
const live2 = (r) => r.acts.map((a) => ({ ...a, age: clock() - a.at }));
function useEye(r, p, cam, f) {
  if (carrying(r, p) || p.cool > clock() || p.stun > clock()) return;
  const a = W.aim(r.plan, live2(r), cam, f);
  if (a.near < 1) { p.cool = clock() + RULE.miss; p.coolMax = RULE.miss; return; }
  fire(r, p, a.kind, a.id);
}
function fire(r, p, kind, id) {
  p.cool = clock() + RULE.eye; p.coolMax = RULE.eye;
  const real = kind !== 'paint' || id === r.plan.paint;
  if (kind === 'pieces') { const set = W.EYES.find((e) => e.id === id).set; r.acts = r.acts.filter((a) => a.kind !== 'pieces' || W.EYES.find((e) => e.id === a.id).set !== set); }
  if (kind === 'erase' && id === 'chand') { const b = r.acts.find((a) => a.kind === 'pieces' && a.id !== 'shelf'); if (b) b.dur = clock() - b.at + RULE.warn; }
  r.acts.push({ kind, id, at: clock(), by: p.id, real, dur: kind === 'erase' ? RULE.warn + RULE.gone : real ? RULE[kind] : 1.6 });
}
function shove(r, p, yaw) {
  const now = clock(); if (p.shoveAt > now || p.stun > now) return;
  p.hide = null; p.shoveAt = now + RULE.shove; p.swing = (p.swing || 0) + 1;
  const f = [-Math.sin(yaw), -Math.cos(yaw)];
  for (const g of [...r.ghosts]) if (g.of !== p.id && Math.abs(g.p[1] - p.p[1]) < 1.4 && Math.hypot(g.p[0] - p.p[0], g.p[2] - p.p[2]) < RULE.reach) { pop(r, g); say(r, `${p.name} shoved a reflection`, g.of, 'It was never there'); }
  for (const o of live(r)) {
    if (o === p || o.safe > now || Math.abs(o.p[1] - p.p[1]) > 1.4) continue;
    const dx = o.p[0] - p.p[0], dz = o.p[2] - p.p[2], d = Math.hypot(dx, dz) || 0.01;
    if (d > RULE.reach || (d > 0.6 && (dx * f[0] + dz * f[1]) / d < 0.35)) continue;
    const had = carrying(r, o), top = o.p[1] > 12.5 && Math.hypot(o.p[0], o.p[2]) < 7.5; drop(r, o, true); if (had && top) had.p = [f[0] * 3, 0, f[1] * 3]; letGo(r, o); o.hide = null; o.stun = now + RULE.stun; o.safe = now + RULE.stun + 2; o.climb = 0;
    if (had) say(r, `${p.name} knocked a mask off ${o.name}`, p.id, top ? 'It fell to the hall floor' : undefined);
    if (o.bot) { o.p[0] += f[0] * 1.6; o.p[2] += f[1] * 1.6; o.path = []; o.node = null; o.plan = null; settle(r, o); }
    else o.ws?.readyState === 1 && o.ws.send(JSON.stringify({ t: 'push', f, by: p.id }));
  }
}

// ---- rival bots walk the house on a path graph ----
function settle(r, b) { const f = W.floorBelow(W.solids(live2(r)), b.p[0], b.p[1] + 0.3, b.p[2]); if (f < b.p[1] - 0.8) { b.fall = Math.max(0, f); b.falling = true; } else if (Math.abs(b.p[0]) > 25.5 || b.p[2] > 22.5) b.p = [...W.nodes[W.nearestNode(b.p)]]; }
function goTo(r, b, node) { const from = b.node || W.nearestNode(b.p), p = W.route(from, node, live2(r)); if (p) b.path = b.node ? p.slice(1) : p; return !!p; }
function step(b, to, sp, dt) { const d = dist(b.p, to), k = Math.min(1, sp * dt / (d || 1)); if (Math.hypot(to[0] - b.p[0], to[2] - b.p[2]) > 0.05) b.yaw = Math.atan2(b.p[0] - to[0], b.p[2] - to[2]); for (let i = 0; i < 3; i++) b.p[i] += (to[i] - b.p[i]) * k; b.run = 1; return d < sp * dt + 0.05; }
function think(r, b, dt) {
  const now = clock(); b.run = 0;
  if (b.fall !== 0 || b.falling) { b.falling = true; b.vy = (b.vy || 0) - 20 * dt; b.p[1] += b.vy * dt; if (b.p[1] <= b.fall) { b.p[1] = b.fall; if (b.vy < -13) b.stun = now + RULE.splat; b.fall = 0; b.falling = false; b.vy = 0; b.path = []; b.node = null; b.plan = null; drop(r, b, true); } return; }
  if (b.stun > now) return;
  const over = r.acts.find((a) => a.kind === 'erase' && now - a.at > RULE.warn && a.id !== 'chand' && W.traps.find((t) => t.id === a.id).boxes.some((i) => { const q = W.boxes[i]; return b.p[0] > q.x0 && b.p[0] < q.x1 && b.p[2] > q.z0 && b.p[2] < q.z1 && Math.abs(b.p[1] - q.y1) < 0.6; }));
  const air = b.p[1] > 13 && Math.abs(b.p[2]) < 1.5 && Math.abs(b.p[0]) > 2 && Math.abs(b.p[0]) < 7.1 && !r.acts.some((a) => a.kind === 'pieces' && a.id === (b.p[0] > 0 ? 'east' : 'west') && now - a.at > RULE.fly);
  if (over || air) { b.p[1] -= 0.7; const f = W.floorBelow(W.solids(live2(r)), b.p[0], b.p[1], b.p[2]); b.fall = Math.max(0.0001, f); return; }
  const m = carrying(r, b), sp = (m ? RULE.carry : RULE.walk) * 0.86;
  const foe = [...live(r), ...r.ghosts].find((o) => o !== b && o.of !== b.id && (o.hide ?? null) === null && Math.hypot(o.p[0] - b.p[0], o.p[2] - b.p[2]) < 1.9 && Math.abs(o.p[1] - b.p[1]) < 1.2);
  if (foe && b.shoveAt < now && Math.random() < (foe.of || carrying(r, foe) ? 1.6 : 0.12) * dt) { b.yaw = Math.atan2(b.p[0] - foe.p[0], b.p[2] - foe.p[2]); shove(r, b, b.yaw); if (!m) b.think = 0; }
  if (b.path.length) { const gate = W.DOORS.find((d) => d.node === b.path[0]); if (gate && r.acts.some((a) => a.kind === 'door' && a.id === gate.id)) { b.path = []; b.node = null; b.think = now + 1.5; return; } if (step(b, W.nodes[b.path[0]], sp, dt)) b.node = b.path.shift(); return; }
  if (b.think > now) return;
  b.think = now + 0.25;
  // work out which masks fit the clues; a flawed one is spotted now and then
  const kept = Object.entries(b.notes).filter(([, q]) => !q.caught), notes = kept.filter(([, q]) => !kept.some(([, o]) => o.trait === q.trait && o.value !== q.value)), fits = r.masks.filter((q) => !b.fakes[q.id] && notes.every(([, c]) => q.look[c.trait] === c.value)), done = W.CLUES.filter((id) => b.notes[id]).length;
  const pool = fits.length ? fits : r.masks.filter((q) => !b.fakes[q.id]), sure = done >= 5 || (done >= 3 && fits.length === 1);
  if (sure && (b.pick === null || !pool.some((q) => q.id === b.pick))) b.pick = pool[randomInt(pool.length)]?.id ?? null;
  if (m) {
    if (m.id !== b.pick) { drop(r, b); b.think = now + 0.6; return; }
    if (!isOpen(r)) { drop(r, b); b.think = now + 3; return; }
    const way = r.acts.find((a) => a.kind === 'pieces' && ['east', 'west'].includes(a.id) && a.dur - (now - a.at) > 2.5);
    if (b.node === 'plat') return;
    if (way && b.p[1] > 13 && now - way.at > RULE.fly && goTo(r, b, 'plat')) return;
    if (b.node === '3c0' || b.node === '3c1') { if (b.cool < now) { drop(r, b); fire(r, b, 'pieces', b.node === '3c0' ? 'east' : 'west'); Object.assign(m, { by: b.id, stand: false }); say(r, `${b.name} opened the way out`, b.id); b.think = now + RULE.fly + 0.1; } else b.think = now + 0.5; return; }
    goTo(r, b, Math.random() < 0.5 ? '3c0' : '3c1'); return;
  }
  if (b.pick === null) {
    const todo = W.CLUES.filter((id) => !b.notes[id]); b.job = todo.includes(b.job) ? b.job : todo[randomInt(todo.length || 1)]; if (!b.job) return;
    const at = W.CLUENODE[b.job]; if (b.node !== at) { b.work = 0; if (!goTo(r, b, at)) b.think = now + 1; return; }
    b.work ||= now + { key: 20, loop: 9, mirror: 12, ink: 18, shadow: 14, giant: 5 }[b.job]; if (now < b.work) return;
    if (isDark(r)[W.roomAt(b.p)]) return; const c = b.notes[find(r, b, b.job)]; if (c) c.caught = c.flaw !== null && Math.random() < 0.4;
    if (Math.random() < 0.3) twist(r, b, b.job); if (Math.random() < 0.25) trick(r, b); b.job = null; b.work = 0; b.think = now + 1.5; return;
  }
  const thief = [...live(r).map((o) => ({ o, m: carrying(r, o) })), ...r.ghosts.filter((g) => g.of !== b.id).map((o) => ({ o, m: { id: -1 } }))].find((q) => q.m && q.o !== b && (q.m.id === b.pick || q.m.id === -1));
  if (thief && Math.abs(thief.o.p[1] - b.p[1]) < 1.2 && dist(thief.o.p, b.p) < 5 && !W.blockedView([b.p[0], b.p[1] + 1, b.p[2]], [thief.o.p[0], thief.o.p[1] + 1, thief.o.p[2]])) { step(b, thief.o.p, sp, dt); b.node = null; b.think = 0; if (W.floorBelow(W.solids(live2(r)), b.p[0], b.p[1] + 0.3, b.p[2]) < b.p[1] - 0.8) settle(r, b); return; }
  if (thief) { const n = W.nearestNode(thief.o.p); if (n !== b.node) { goTo(r, b, n); b.path = b.path.slice(0, 3); } return; }
  const goal = r.masks.find((q) => q.id === b.pick), n = goal.stand ? goal.node : W.nearestNode(goal.p); if (!n || goal.by) { b.pick = goal.by ? b.pick : pool.filter((q) => q.id !== b.pick && q.node)[0]?.id ?? null; b.think = now + 1; return; }
  if (b.node !== n) { goTo(r, b, n); return; }
  if (dist(b.p, goal.p) > 1.5) { step(b, goal.p, sp, dt); b.think = 0; return; }
  if (!isOpen(r)) { b.think = now + 1; return; }
  take(r, b); b.node = null;
}

function tick(r, dt) {
  const now = clock();
  if (r.phase === 'over' && now > r.next) { if (r.night + 1 < RULE.nights) startNight(r, r.night + 1); else r.phase = 'final'; }
  if (r.phase !== 'play') return;
  r.acts = r.acts.filter((a) => now - a.at < a.dur);
  if (now > r.ends) return endNight(r, null);
  for (const g of [...r.ghosts]) { g.run = 1; if (now > g.until || !g.path?.length) pop(r, g); else if (step(g, W.nodes[g.path[0]], RULE.carry, dt)) g.path.shift(); }
  if (!r.ropeSaid && isOpen(r)) { r.ropeSaid = true; say(r, 'The rope is down', null, 'Take the mask you believe in'); }
  if (r.key.done && now > r.key.done) placeKey(r, (r.keyAt + 1 + randomInt(2)) % 3);
  for (const p of live(r)) {
    if (p.bot) think(r, p, dt);
    const m = carrying(r, p); if (m) m.p = [p.p[0], p.p[1], p.p[2]];
    const up = m && isOpen(r) && Math.hypot(p.p[0], p.p[2]) < 1.3 && p.p[1] > 13 && p.p[1] < 15 && p.stun < now;
    if (!up) { p.climb = 0; continue; }
    p.climb += dt;
    if (p.climb < RULE.climb) continue;
    if (m.real) return endNight(r, p);
    p.points -= RULE.wrong; r.players.forEach((o) => { o.fakes[m.id] = true; });
    const liars = [...new Set(Object.values(p.notes).filter((q) => q.liar && q.liar !== p.id && m.look[q.trait] === q.value).map((q) => q.liar))].map((id) => r.players.find((o) => o.id === id)).filter(Boolean);
    for (const o of liars) { o.points += RULE.fooled; r.believed.push(`${p.name} believed ${o.name}'s lie`); }
    say(r, `${p.name} took out a fake: -${RULE.wrong}`, p.id, liars.length ? `${liars.map((o) => o.name).join(' and ')} fooled them: +${RULE.fooled}` : 'Now everyone knows that one is fake');
    p.p = [...W.SPAWN[2]]; p.jump++; p.climb = 0; p.path = []; p.node = null; p.pick = null; const s = W.SPOTS[r.plan.masks[m.id].at]; Object.assign(m, { by: null, p: [...s.at], stand: true, node: s.node });
  }
}
const n2 = (v) => Math.round(v * 100) / 100;
function snapshot(r) {
  const now = clock();
  return { t: 's', now: Date.now() / 1000, code: r.code, phase: r.phase, night: r.night, left: r.phase === 'play' ? r.ends - now : 0, host: r.players.find((p) => p.ws)?.id, winner: r.winner, next: r.phase === 'over' ? Math.max(0, r.next - now) : 0, plan: r.plan && { ...r.plan, real: undefined }, news: r.news,
    open: r.phase === 'play' && isOpen(r), ropeIn: r.phase === 'play' ? Math.max(0, RULE.rope - RULE.night + r.ends - now) : 0, lamp: r.lamp, clues: r.clues && Object.fromEntries(W.CLUES.map((id) => [id, { trait: r.clues[id].trait, value: r.clues[id].value }])), report: r.report, key: r.key && { ...r.key, p: r.key.p.map(n2), s: n2(r.key.s) }, ghosts: (r.ghosts || []).map((g) => ({ id: g.id, of: g.of, color: g.color, p: g.p.map(n2), yaw: n2(g.yaw), jump: 0 })),
    acts: (r.acts || []).map((a) => ({ kind: a.kind, id: a.id, age: n2(now - a.at), dur: a.dur, by: a.by, real: a.real })),
    masks: (r.masks || []).map((m) => ({ id: m.id, p: m.p.map(n2), ang: m.ang, by: m.by, stand: m.stand, look: m.look })),
    players: r.players.map((p) => ({ id: p.id, name: p.name, color: p.color, on: !!(p.ws || p.bot), bot: !!p.bot, points: p.points, p: p.p.map(n2), yaw: n2(p.yaw), run: p.run, air: p.bot ? !!p.falling : p.air, stun: Math.max(0, n2(p.stun - now)), cool: Math.max(0, n2(p.cool - now)), coolMax: p.coolMax || RULE.eye, shove: Math.max(0, n2(p.shoveAt - now)), climb: n2(p.climb), swing: p.swing || 0, jump: p.jump, fakes: p.fakes, notes: Object.fromEntries(Object.entries(p.notes || {}).map(([k, q]) => [k, { trait: q.trait, value: q.value, flaw: q.flaw, n: q.n }])), twists: p.twists, trick: Math.max(0, n2((p.trickAt || 0) - now)), hide: p.hide ?? null, doubled: p.doubled })) };
}
const send = (r) => { const base = snapshot(r); for (const p of r.players) if (p.ws?.readyState === 1) p.ws.send(JSON.stringify({ ...base, players: base.players.map((o) => o.id === p.id ? o : { ...o, notes: undefined, twists: undefined, trick: undefined }) })); };
function addPlayer(r, extra) {
  const color = COLORS.find((c) => !r.players.some((p) => p.color === c)); if (!color) return null;
  const p = { id: randomUUID().slice(0, 8), token: randomUUID(), color, points: 0, p: [...W.SPAWN[r.players.length % 6]], yaw: 0, run: 0, air: false, stun: 0, cool: 0, shoveAt: 0, climb: 0, fakes: {}, notes: {}, jump: 1, path: [], fall: 0, think: 0, node: null, ...extra };
  r.players.push(p); return p;
}

const wss = new WebSocketServer({ server, maxPayload: 2048 }), vec = (v, n = 3) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
wss.on('connection', (ws) => {
  let r, p; ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !p) {
      if (m.create) { let c; do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(24)]).join(''); } while (rooms.has(c)); r = { code: c, phase: 'lobby', players: [], news: [], newsId: 0, seen: clock() }; rooms.set(c, r); } else r = rooms.get(String(m.code || '').toUpperCase());
      const no = (text) => { r = null; ws.send(JSON.stringify({ t: 'error', text })); };
      if (!r) return no('No room with that code');
      p = m.token && r.players.find((o) => o.token === m.token);
      if (p) { const old = p.ws; p.ws = ws; p.jump++; old?.close(); }
      else { p = addPlayer(r, { ws, name: String(m.name || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 10) || 'Thief' }); if (!p) return no('The room is full'); }
      ws.send(JSON.stringify({ t: 'you', id: p.id, token: p.token, code: r.code })); return send(r);
    }
    if (!p || p.ws !== ws) return;
    const host = r.players.find((o) => o.ws) === p;
    if (m.t === 'bot' && host && r.phase === 'lobby') { const bots = r.players.filter((o) => o.bot); if (m.n > 0) addPlayer(r, { bot: true, name: NAMES.find((n) => !bots.some((b) => b.name === n)) }); else if (bots.length) r.players = r.players.filter((o) => o !== bots.at(-1)); return send(r); }
    if (m.t === 'start' && host && (r.phase === 'lobby' || r.phase === 'final')) { r.players.forEach((o) => { o.points = 0; }); return startNight(r, 0); }
    if (m.t === 'next' && host && r.phase === 'over') { r.next = 0; return; }
    if (r.phase !== 'play') return;
    if (m.t === 'me' && vec(m.p) && Number.isFinite(m.yaw) && m.jump === p.jump && p.hide === null) Object.assign(p, { p: [Math.max(-26, Math.min(52, m.p[0])), Math.max(-1, Math.min(20, m.p[1])), Math.max(-11, Math.min(23, m.p[2]))], yaw: m.yaw, run: m.run ? 1 : 0, air: !!m.air });
    if (m.t === 'eye' && vec(m.cam) && vec(m.f)) useEye(r, p, m.cam, m.f);
    if (m.t === 'shove' && Number.isFinite(m.yaw)) shove(r, p, m.yaw);
    if (m.t === 'hand') use(r, p, m);
    if (m.t === 'out') p.hide = null;
    if (m.t === 'key' && r.key.by === p.id && vec(m.p) && Number.isFinite(m.s) && W.inLibrary(m.p)) { r.key.p = m.p; r.key.s = Math.max(0.1, Math.min(4, m.s)); if (m.drop) letGo(r, p); }
    if (m.t === 'splat') { drop(r, p, true); letGo(r, p); p.stun = clock() + RULE.splat; }
    if (m.t === 'spy' && vec(m.cam) && vec(m.f) && p.hide === null && dist(m.cam, p.p) < 7 && W.clueView(r.plan, r.lamp, isDark(r), m.id, m.cam, m.f) === 1) find(r, p, m.id);
    if (m.t === 'twist') twist(r, p, m.id);
    if (m.t === 'trick') trick(r, p);
  });
  ws.on('close', () => { if (!p || p.ws !== ws) return; p.ws = null; if (r.phase === 'play') { drop(r, p); letGo(r, p); p.hide = null; } if (r.phase === 'lobby') r.players = r.players.filter((o) => o !== p); });
});
let last = clock();
setInterval(() => { const now = clock(), dt = Math.min(1, now - last), n = Math.ceil(dt / 0.06); last = now; for (const [c, r] of rooms) { if (r.players.some((p) => p.ws)) r.seen = now; else { if (now - r.seen > 90 * FAST) rooms.delete(c); continue; } for (let i = 0; i < n; i++) tick(r, dt / n); send(r); } }, 50);
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);
server.listen(PORT, () => console.log(`\n  The Heist\n  This computer:        http://localhost:${PORT}\n  Phones (same Wi-Fi):  http://${lan()}:${PORT}\n`));
