// Smooth motion: a camera arm that glides around obstacles, and rivals replayed from buffered server positions.
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// Distance along a ray to a box grown by r. Infinity if missed or already inside.
export function reach(b, o, d, r) {
  let lo = -Infinity, hi = Infinity; const mn = [b.x0 - r, b.y0 - r, b.z0 - r], mx = [b.x1 + r, b.y1 + r, b.z1 + r];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return Infinity; continue; }
    const a = (mn[i] - o[i]) / d[i], c = (mx[i] - o[i]) / d[i]; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
  }
  return hi > lo && lo >= 0 ? lo : Infinity;
}
const cast = (list, o, d, max, r) => { let m = max; for (const b of list) m = Math.min(m, reach(b, o, d, r)); return m; };

export class Arm {
  constructor(side) { this.max = side; this.side = side; this.dist = 3.9; this.post = 3.9; }
  // Walls and floors stop the camera; pillars and stairs only ease it closer.
  update(dt, near, focus, yaw, f, want, exact) {
    const hard = near.filter((b) => !b.rail && !b.oneway && !b.col && !b.prop && b.mat !== 'step'), pillars = near.filter((b) => b.col || b.prop);
    const o = [focus.x, focus.y, focus.z], right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const s = cast(hard, o, right, this.max + 0.16, 0.12) - 0.16; this.side = Math.min(damp(this.side, s, 7, dt), Math.max(0, s + 0.04));
    const p = [o[0] + right[0] * this.side, o[1], o[2] + right[2] * this.side], back = f.map((v) => -v);
    this.post = damp(this.post, cast(pillars, p, back, want, 0.05), 2.6, dt);
    const wall = cast(hard, p, back, want, 0.14), early = Math.min(wall, cast(hard, p, back, want, exact ? 0.2 : 0.6) + (exact ? 0.06 : 0.2), this.post);
    this.dist = Math.max(0.3, Math.min(wall, damp(this.dist, early, early < this.dist ? 9 : 3.5, dt)));
    return [p[0] + back[0] * this.dist, p[1] + back[1] * this.dist, p[2] + back[2] * this.dist];
  }
}

// Shows everyone a moment in the past so there are always two known positions to move between.
export class Replay {
  constructor(delay = 0.13) { this.delay = delay; this.s = []; this.off = null; }
  add(snap, now) { const o = now / 1000 - snap.now; this.off = this.off === null || Math.abs(o - this.off) > 1 ? o : Math.min(o, this.off + 0.002); this.s.push(snap); if (this.s.length > 12) this.s.shift(); }
  at(id, now) {
    const t = now / 1000 - this.off - this.delay; let i = this.s.length - 1; while (i > 0 && this.s[i].now > t) i--;
    const a = this.s[i], b = this.s[i + 1] || a, find = (s) => s?.players.find((p) => p.id === id) || s?.ghosts?.find((p) => p.id === id), p = find(a), q = find(b); if (!p || !q) return q || p;
    const k = b === a ? 0 : Math.max(0, Math.min(1, (t - a.now) / (b.now - a.now)));
    if (p.jump !== q.jump || Math.hypot(p.p[0] - q.p[0], p.p[2] - q.p[2]) > 2.5) return q;
    const turn = Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw));
    return { ...q, p: p.p.map((v, j) => v + (q.p[j] - v) * k), yaw: p.yaw + turn * k };
  }
}
