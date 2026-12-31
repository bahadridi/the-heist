const TAU = Math.PI * 2;
export const hints = {
  library: 'Move your eye until the hanging key exactly fills the glowing lock slot.',
  gallery: 'Shift your viewpoint until the floating shards join into one golden eye.',
  mirror: 'Slide and dim the halo onto the gold ring until the puppet strings join.',
};

const stops = (g, cols) => {
  cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k));
  return g;
};
const lin = (c, x, y, X, Y, ...k) => stops(c.createLinearGradient(x, y, X, Y), k);
const rad = (c, x, y, r, ...k) => stops(c.createRadialGradient(x, y, 0, x, y, r), k);
const gold = (c, x, y, X, Y) => lin(c, x, y, X, Y, '#6b4415', '#f6dc93', '#a87125', '#ffedb5', '#75501c');

function paint(c, fill, stroke, lw = 1) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}
function trace(c, pts, open) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  if (!open) c.closePath();
}
function poly(c, pts, fill, stroke, lw) {
  trace(c, pts);
  paint(c, fill, stroke, lw);
}
function line(c, pts, stroke, lw) {
  trace(c, pts, true);
  paint(c, null, stroke, lw);
}
function oval(c, x, y, rx, ry, fill, stroke, lw) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  paint(c, fill, stroke, lw);
}
const disc = (c, x, y, r, f, s, l) => oval(c, x, y, r, r, f, s, l);
function box(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function rosette(c, x, y, r) {
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    disc(c, x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 0.65, r * 0.36, '#b98232', '#5b3810', 0.7);
  }
  disc(c, x, y, r * 0.5, rad(c, x - 2, y - 2, r * 0.6, '#fff2c0', '#99651f'), '#5b3810', 0.7);
}
function curtain(c, s) {
  for (let i = 5; i >= 0; i--) {
    const x = 310 - i * 13,
      sway = i * 5;
    c.beginPath();
    c.moveTo(s * (x - 15), -230);
    c.bezierCurveTo(s * (x - 22), -60, s * (x + sway), 30, s * (x + sway - 4), 70);
    c.quadraticCurveTo(s * (x - 12), 140, s * (x - 16), 230);
    c.lineTo(s * 420, 230);
    c.lineTo(s * 420, -230);
    c.closePath();
    paint(c, lin(c, s * (x - 18), 0, s * (x + 9), 0, '#2a0610', '#8d2235', '#35070f'));
  }
  line(
    c,
    [
      [s * 266, 74],
      [s * 330, 58],
    ],
    '#d6a54b',
    6,
  );
  rosette(c, s * 285, 70, 9);
}

/* ---------- LIBRARY: near key eclipses a distant key-shaped light ---------- */
function keyPath(c) {
  c.beginPath();
  for (const [x, y] of [
    [0, -42],
    [-17, -24],
    [17, -24],
  ]) {
    c.moveTo(x + 15, y);
    c.arc(x, y, 15, 0, TAU);
    c.moveTo(x + 7, y);
    c.arc(x, y, 7, 0, TAU, true);
  }
  c.rect(-4.5, -20, 9, 76);
  c.rect(-9, -4, 18, 6);
  c.rect(3, 31, 19, 8);
  c.rect(3, 45, 23, 9);
}
const BOOKS = ['#6d1b2b', '#174c50', '#9a6b2c', '#3c1420', '#0e3439', '#c1a46c', '#4d2a18'];

function library(c, v, dx, dy, t) {
  const ox = (v[0] - 0.5) * 70,
    oy = (v[1] - 0.5) * 46,
    F = 1.9,
    N = 0.75;
  const q = (x, y, z) => [(x + ox) / z, (y + oy) / z];
  const quad = (a, b, d, e, f, s) => poly(c, [a, b, d, e], f, s, 1);
  quad(
    q(-340, -205, N),
    q(340, -205, N),
    q(340, -205, F),
    q(-340, -205, F),
    lin(c, 0, -220, 0, -90, '#07191d', '#1d4a4c'),
  );
  quad(
    q(-340, 205, N),
    q(340, 205, N),
    q(340, 205, F),
    q(-340, 205, F),
    lin(c, 0, 100, 0, 220, '#4b2917', '#160b09'),
  );
  for (let i = -4; i <= 4; i++) {
    line(c, [q(i * 80, -205, N), q(i * 80, -205, F)], '#a8772f66', 1.5);
    line(c, [q(i * 80, 205, N), q(i * 80, 205, F)], '#13080799', 1.5);
  }
  quad(
    q(-130, 205, N),
    q(130, 205, N),
    q(130, 205, F),
    q(-130, 205, F),
    lin(c, 0, 100, 0, 210, '#8c2437', '#35091a'),
    '#c8973f',
  );
  const z = (i) => N * Math.pow(F / N, i / 15);
  for (const s of [-1, 1]) {
    quad(q(s * 340, -205, N), q(s * 340, -205, F), q(s * 340, 205, F), q(s * 340, 205, N), '#160c0b');
    for (let r = 0; r < 5; r++) {
      const base = -205 + (r + 1) * 82;
      for (let i = 0; i < 15; i++) {
        const n = (i * 17 + r * 29 + (s > 0 ? 11 : 0)) % 37,
          top = base - 50 - (n % 5) * 5;
        const a = z(i + 0.06),
          b = z(i + 0.94);
        quad(q(s * 340, top, a), q(s * 340, top, b), q(s * 340, base, b), q(s * 340, base, a), BOOKS[n % 7]);
        line(c, [q(s * 340, top + 12, a), q(s * 340, top + 12, b)], '#e3bd6b88', 1);
      }
      line(c, [q(s * 338, base, N), q(s * 338, base, F)], '#a8772f', 3);
    }
  }
  const [lx, ly] = q(0, 0, F);
  c.save();
  c.translate(lx, ly);
  box(c, -179, -108, 358, 216, lin(c, 0, -108, 0, 108, '#0b2b30', '#1c5355', '#08262b'));
  c.strokeStyle = gold(c, -179, -108, 179, 108);
  c.lineWidth = 5;
  c.strokeRect(-176, -105, 352, 210);
  for (const s of [-1, 1]) {
    box(c, s * 145 - 13, -102, 26, 204, gold(c, s * 145 - 13, 0, s * 145 + 13, 0));
    for (let i = -1; i < 2; i++)
      line(
        c,
        [
          [s * 145 + i * 6, -82],
          [s * 145 + i * 6, 82],
        ],
        '#5b381088',
        1.5,
      );
    rosette(c, s * 145, -90, 12);
    rosette(c, s * 145, 90, 12);
    c.lineWidth = 1.5;
    c.strokeStyle = '#c8973f';
    c.strokeRect(s * 105 - 16, -88, 32, 176);
  }
  disc(c, 0, 0, 84, gold(c, -70, -80, 70, 80), '#3d250b', 2);
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    disc(c, Math.cos(a) * 77, Math.sin(a) * 77, 3, '#ffe9aa', '#6b4415', 0.7);
  }
  disc(c, 0, 0, 69, rad(c, 0, 0, 69, '#174347', '#061619'), '#6b4415', 2);
  disc(
    c,
    0,
    0,
    68,
    rad(c, 0, 0, 68, `rgba(255,205,105,${0.42 + Math.sin(t * 2) * 0.06})`, 'rgba(255,180,70,0)'),
  );
  keyPath(c);
  paint(c, '#fff3bd', '#ffc95c', 1.5);
  c.restore();

  c.save();
  c.translate(lx + dx * 270, ly + dy * 185);
  const k = 1 + dy * 0.5;
  c.scale(k, k);
  line(
    c,
    [
      [0, -56],
      [0, -600],
    ],
    '#d9b566',
    1.2,
  );
  keyPath(c);
  paint(c, lin(c, -30, -50, 30, 55, '#e8bd62', '#7b4c18', '#c18b38', '#4c2b0d'), '#2a1606', 1.2);
  line(
    c,
    [
      [-2, 4],
      [-2, 53],
    ],
    '#ffe7a5',
    1.3,
  );
  c.restore();
}

/* ---------- GALLERY: shards hang at different depths ---------- */
const V = [
  [-165, -100],
  [-40, -100],
  [70, -100],
  [165, -100],
  [165, 10],
  [165, 100],
  [50, 100],
  [-60, 100],
  [-165, 100],
  [-165, -10],
  [-55, -15],
  [45, 20],
  [60, -40],
];
const SHARDS = [
  [[10, 12, 11], -0.3, 0.3],
  [[0, 1, 10, 9], -0.85, 0.6],
  [[4, 5, 6, 11, 12], -0.6, -0.75],
  [[1, 2, 12, 10], 0.5, -0.9],
  [[7, 8, 9, 10], 0.7, -0.5],
  [[6, 7, 10, 11], -0.45, 0.9],
  [[2, 3, 4, 12], 1, 0.7],
].map(([ids, a, b]) => ({ p: ids.map((i) => V[i]), a, b }));

function almond(c) {
  c.beginPath();
  c.moveTo(-142, 8);
  c.bezierCurveTo(-75, -88, 70, -92, 142, -4);
  c.bezierCurveTo(75, 78, -65, 84, -142, 8);
}
function eye(c) {
  box(c, -166, -101, 332, 202, lin(c, 0, -100, 0, 100, '#0a3d45', '#28585a', '#7d2032', '#30070f'));
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28;
    line(
      c,
      [
        [Math.cos(a) * 60, Math.sin(a) * 60],
        [Math.cos(a) * 210, Math.sin(a) * 210],
      ],
      '#dda94a77',
      i % 2 ? 1 : 4,
    );
  }
  almond(c);
  paint(c, lin(c, 0, -70, 0, 70, '#a99878', '#fff4d8', '#d9bd94'));
  c.save();
  almond(c);
  c.clip();
  disc(c, 0, -3, 61, rad(c, 0, -3, 61, '#fff0a5', '#e8a638', '#a65b1a', '#0b4247'), '#062327', 4);
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36,
      r = 46 + (i % 3) * 5;
    line(
      c,
      [
        [Math.cos(a) * 29, Math.sin(a) * 29 - 3],
        [Math.cos(a) * r, Math.sin(a) * r - 3],
      ],
      '#6b2c1099',
      1.4,
    );
  }
  disc(c, 0, -3, 31, '#07171b');
  poly(
    c,
    [
      [-17, 18],
      [-17, -5],
      [-21, -5],
      [-9, -18],
      [-9, -25],
      [-4, -25],
      [-4, -22],
      [0, -27],
      [21, -5],
      [17, -5],
      [17, 18],
    ],
    '#d8a045',
  );
  for (const x of [-10, 4]) box(c, x, -4, 6, 8, '#fff3bd');
  box(c, -3, 8, 6, 10, '#35070f');
  oval(c, 22, -30, 9, 6, '#fffbeacc');
  c.restore();
  almond(c);
  paint(c, null, '#1c0a0c', 5);
  for (let i = -5; i <= 5; i++) {
    const x = i * 22,
      y = -67 + i * i * 1.7;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x * 1.12, y - 10, x * 1.25, y - 24);
    paint(c, null, '#1c0a0c', 4);
  }
  c.beginPath();
  c.moveTo(-62, 57);
  c.quadraticCurveTo(-76, 82, -62, 86);
  c.quadraticCurveTo(-48, 82, -62, 57);
  paint(c, '#9ed1c9', '#fff4d8', 1);
}

function gallery(c, v, dx, dy, t) {
  box(c, -600, -400, 1200, 800, rad(c, 0, -20, 370, '#27666a', '#103d43', '#051a1f'));
  for (let y = -3; y < 3; y++)
    for (let x = -5; x <= 5; x++) {
      const X = x * 56 + (y & 1) * 28 + (v[0] - 0.5) * 12,
        Y = y * 52 + 20;
      poly(
        c,
        [
          [X, Y - 17],
          [X + 8, Y],
          [X, Y + 17],
          [X - 8, Y],
        ],
        null,
        '#6ea09a30',
        1.3,
      );
      disc(c, X, Y, 3, '#6ea09a35');
    }
  box(c, -600, 143, 1200, 300, lin(c, 0, 143, 0, 200, '#63192a', '#1b050b'));
  box(c, -600, 140, 1200, 5, '#c18b38');
  curtain(c, -1);
  curtain(c, 1);
  box(c, -188, -123, 376, 246, '#02090b88');
  box(c, -166, -101, 332, 202, rad(c, 0, 0, 190, '#123238', '#030b0e'));
  c.strokeStyle = gold(c, -185, -120, 185, 120);
  c.lineWidth = 19;
  c.strokeRect(-176, -111, 352, 222);
  c.strokeStyle = '#5b3810';
  c.lineWidth = 1.5;
  c.strokeRect(-178, -113, 356, 226);
  for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) disc(c, i * 20, s * 116, 2.4, '#ffedb5');
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) rosette(c, a * 177, b * 112, 17);
    rosette(c, 0, a * 112, 13);
  }
  for (const s of SHARDS) {
    const x = dx * 235 * s.a,
      y = dy * 175 * s.b,
      p = s.p[0];
    c.save();
    c.translate(x, y);
    line(c, [p, [p[0], -600]], '#e8cf9244', 0.8);
    c.save();
    c.translate(5, 7);
    poly(c, s.p, '#00080b77');
    c.restore();
    c.save();
    trace(c, s.p);
    c.clip();
    eye(c);
    c.restore();
    poly(c, s.p, null, '#f0cd7c', 1.3);
    c.restore();
  }
  const g = Math.sin(t * 0.6) * 20;
  poly(
    c,
    [
      [-40 + g, -230],
      [40 + g, -230],
      [190, 150],
      [-190, 150],
    ],
    'rgba(255,225,155,.05)',
  );
}

/* ---------- MIRROR: halo size is lamp brightness, strings show position ---------- */
function puppeteer(c, dx) {
  c.beginPath();
  c.moveTo(-145, 160);
  c.bezierCurveTo(-135, -30, -80, -65, 0, -76);
  c.bezierCurveTo(80, -65, 135, -30, 145, 160);
  c.closePath();
  paint(c, lin(c, -120, 0, 120, 0, '#19060d', '#69192b', '#250711', '#69192b', '#19060d'), '#ab7836', 1.5);
  poly(
    c,
    [
      [-23, -76],
      [0, -48],
      [23, -76],
      [12, 150],
      [-12, 150],
    ],
    '#0b2329',
    '#ab7836',
    1,
  );
  oval(c, 0, -95, 23, 29, lin(c, -23, 0, 23, 0, '#8c7660', '#fff0cf', '#a58768'), '#26120e', 1);
  for (const s of [-1, 1]) {
    oval(c, s * 9, -98, 6, 4, '#170c0d');
    disc(c, s * 9 + dx * 4, -98, 1.8, '#ffd36f');
    line(
      c,
      [
        [s * 3, -106],
        [s * 16, -109],
      ],
      '#26120e',
      2,
    );
  }
  poly(
    c,
    [
      [0, -96],
      [-3, -85],
      [3, -85],
    ],
    '#9b7b5d',
  );
  c.beginPath();
  c.arc(0, -86, 11, 0.3, Math.PI - 0.3);
  paint(c, null, '#6d1524', 2);
  box(c, -21, -158, 42, 40, lin(c, -21, 0, 21, 0, '#061418', '#25545a', '#061418'));
  box(c, -21, -127, 42, 6, '#a6343f');
  oval(c, 0, -118, 35, 5, '#0c272d', '#ab7836', 1);
}
function mirror(c, v, dx, dy, t) {
  box(c, -600, -400, 1200, 800, rad(c, 0, 0, 370, '#7a2135', '#430f1e', '#160409'));
  for (let i = -15; i <= 15; i++) box(c, i * 20 - 2, -300, 4, 600, '#d08a5518');
  curtain(c, -1);
  curtain(c, 1);
  oval(c, 4, -2, 178, 172, '#0a020577');
  oval(c, 0, -9, 166, 162, null, gold(c, -160, -160, 160, 160), 20);
  oval(c, 0, -9, 168, 164, null, '#5b3810', 1.5);
  for (let i = 0; i < 40; i++) {
    const a = (i * TAU) / 40;
    if (i % 10) disc(c, Math.cos(a) * 171, Math.sin(a) * 167 - 9, 3, '#ffe3a0', '#6b4415', 0.7);
  }
  for (const s of [-1, 1]) {
    rosette(c, s * 167, -9, 17);
    rosette(c, 0, -9 + s * 160, 15);
  }

  c.save();
  c.beginPath();
  c.ellipse(0, -9, 156, 152, 0, 0, TAU);
  c.clip();
  box(c, -160, -165, 320, 320, rad(c, 0, -30, 180, '#286064', '#0b2a30', '#03090c'));
  puppeteer(c, dx);
  c.globalAlpha = dy < 0 ? Math.min(0.86, -dy * 2) : Math.min(0.84, dy * 1.9);
  box(
    c,
    -160,
    -165,
    320,
    320,
    dy < 0 ? lin(c, -150, -150, 150, 150, '#8fa9a7', '#f4f2e2', '#91aaa8', '#e9e7d8', '#789492') : '#010608',
  );
  c.globalAlpha = 1;

  // Fixed hands and upper strings remain readable at any brightness.
  for (const s of [-1, 1]) {
    line(
      c,
      [
        [s * 62, -36],
        [s * 12, -29],
      ],
      '#8b5823',
      5,
    );
    oval(c, s * 38, -34, 13, 8, '#ecd3aa', '#40221a', 1.2);
    for (let i = 0; i < 4; i++)
      line(
        c,
        [
          [s * (30 + i * 5), -33],
          [s * (29 + i * 5), -22],
        ],
        '#ecd3aa',
        3.5,
      );
    for (const x of [18, 48]) {
      line(
        c,
        [
          [s * x, -31],
          [s * x, 15],
        ],
        '#2a1409',
        3.2,
      );
      line(
        c,
        [
          [s * x, -31],
          [s * x, 15],
        ],
        '#ffe0a0',
        1.5,
      );
      disc(c, s * x, 15, 2.6, '#ffe0a0', '#2a1409', 0.8);
    }
  }
  const hx = dx * 230,
    R = 85 * (1 - dy * 1.15);
  disc(
    c,
    hx,
    15,
    R,
    rad(c, hx, 15, R, 'rgba(255,224,145,.12)', 'rgba(255,205,100,.14)', 'rgba(255,215,125,.4)'),
  );
  c.save();
  c.translate(hx, 0);
  for (const s of [-1, 1]) {
    for (const [x, X, Y] of [
      [18, 7, 43],
      [48, 36, 66],
    ]) {
      line(
        c,
        [
          [s * x, 15],
          [s * X, Y],
        ],
        '#2a1409',
        3.2,
      );
      line(
        c,
        [
          [s * x, 15],
          [s * X, Y],
        ],
        '#fff1cb',
        1.5,
      );
      disc(c, s * x, 15, 2.6, '#fff1cb', '#2a1409', 0.8);
    }
    line(
      c,
      [
        [s * 9, 69],
        [s * 23, 77],
        [s * 36, 66],
      ],
      '#d9b98b',
      5,
    );
    line(
      c,
      [
        [s * 6, 98],
        [s * 10, 114],
        [s * 8, 128],
      ],
      '#d9b98b',
      5,
    );
    disc(c, s * 36, 66, 4, '#fff0cf', '#40221a', 1);
  }
  poly(
    c,
    [
      [-10, 65],
      [10, 65],
      [18, 102],
      [-18, 102],
    ],
    lin(c, -15, 0, 15, 0, '#0c3a40', '#36898a', '#0c3a40'),
    '#d6a54b',
    1.2,
  );
  disc(c, 0, 52, 12, rad(c, -3, 48, 15, '#fff6df', '#c99f70'), '#40221a', 1);
  disc(c, -4, 51, 1.7, '#1c0a0c');
  disc(c, 4, 51, 1.7, '#1c0a0c');
  line(
    c,
    [
      [-4, 57],
      [4, 57],
    ],
    '#8c2437',
    1.8,
  );
  c.restore();

  disc(c, 0, 15, 85, null, '#3a210b', 4.5);
  disc(c, 0, 15, 85, null, '#e6b655', 2.2);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      x = Math.cos(a),
      y = Math.sin(a);
    line(
      c,
      [
        [x * 80, y * 80 + 15],
        [x * 90, y * 90 + 15],
      ],
      '#ffe3a0',
      1.6,
    );
  }
  disc(c, hx, 15, R, null, '#3b1a08aa', 5);
  disc(c, hx, 15, R, null, '#fff8d8', 2.4);
  poly(
    c,
    [
      [-120, -170],
      [-80, -170],
      [-150, 60],
      [-175, 60],
    ],
    '#ffffff12',
  );
  c.restore();

  const x = (v[0] - 0.5) * 330,
    L = 1.25 - v[1] * 0.95,
    f = L * (1 + Math.sin(t * 9) * 0.05);
  box(c, -600, 168, 1200, 200, lin(c, 0, 168, 0, 195, '#b98232', '#3b1a0b'));
  disc(c, x, 138, 60 * L, rad(c, x, 138, 60 * L, 'rgba(255,190,80,.45)', 'rgba(255,170,60,0)'));
  box(c, x - 6, 147, 12, 24, lin(c, x - 6, 0, x + 6, 0, '#b69a70', '#fff3d6', '#a98c63'));
  oval(c, x, 172, 18, 4, '#d6a54b', '#5b3810', 1);
  c.beginPath();
  c.moveTo(x, 147 - 25 * f);
  c.quadraticCurveTo(x + 10 * f, 144, x, 147);
  c.quadraticCurveTo(x - 10 * f, 144, x, 147 - 25 * f);
  paint(c, lin(c, 0, 122, 0, 147, '#ffb03f', '#fff8d0'));
}

export function drawTrial(ctx, w, h, wing, values, targets, time = 0) {
  const s = Math.min(w / 600, h / 370);
  const dx = values[0] - targets[0],
    dy = values[1] - targets[1];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.fillStyle = '#07191d';
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);
  ctx.lineJoin = ctx.lineCap = 'round';
  (wing === 'gallery' ? gallery : wing === 'mirror' ? mirror : library)(ctx, values, dx, dy, time);
  box(ctx, -600, -400, 1200, 800, rad(ctx, 0, 0, 400, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(1,5,8,.7)'));
  ctx.restore();
}
