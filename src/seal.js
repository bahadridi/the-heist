const TAU = Math.PI * 2;

// Right half of each emblem in unit space (seal radius = 1), mirrored on draw.
// o: outline, d: engraved detail, j: jewels [x, y, r]
const SYMBOLS = {
  crown: {
    o: 'M0 .36L.4 .36L.54 -.24Q.38 .02 .25 .03Q.1 -.1 0 -.44',
    d: 'M0 .27L.42 .27M0 .15L.45 .15M0 -.24Q.07 -.02 .2 .1M.46 -.06Q.4 .08 .29 .1',
    j: [
      [0, -0.49, 0.045],
      [0.55, -0.29, 0.038],
      [0, 0.21, 0.036],
      [0.16, 0.21, 0.024],
      [0.31, 0.21, 0.03],
    ],
  },
  eye: {
    o: 'M0 -.32Q.32 -.3 .6 0Q.32 .3 0 .32',
    d: 'M0 -.23A.23 .23 0 0 1 0 .23M0 -.19A.19 .19 0 0 1 0 .19M.1 -.38L.14 -.52M.28 -.32L.37 -.46M.44 -.21L.56 -.31M.1 .38L.14 .5M.28 .32L.37 .44M.44 .21L.56 .3',
    j: [
      [0, 0, 0.1],
      [0.42, 0, 0.022],
      [0, -0.46, 0.03],
      [0, 0.45, 0.025],
    ],
  },
  moth: {
    o: 'M0 -.2Q.2 -.5 .6 -.42Q.6 -.08 .3 .04Q.46 .22 .3 .46Q.1 .4 0 .16',
    d: 'M0 -.3Q.1 -.2 .07 .1Q.05 .34 0 .42M.02 -.3Q.06 -.5 .23 -.56M.07 -.12Q.3 -.34 .55 -.38M.07 -.06Q.3 -.16 .52 -.18M.07 .06Q.22 .16 .29 .4M0 -.1L.08 -.1M0 0L.08 0M0 .1L.07 .1M0 .2L.06 .2',
    j: [
      [0.36, -0.25, 0.06],
      [0.25, 0.24, 0.042],
      [0.24, -0.56, 0.018],
      [0, -0.27, 0.04],
    ],
  },
  hourglass: {
    o: 'M0 -.52L.38 -.52L.38 -.43L.31 -.43Q.31 -.16 .035 0Q.31 .16 .31 .43L.38 .43L.38 .52L0 .52',
    d: 'M0 -.43L.31 -.43M0 .43L.31 .43M0 -.22Q.12 -.18 .22 -.2M0 .2Q.1 .3 .27 .39M.35 -.43L.35 .43M0 -.18L0 .2',
    j: [
      [0, -0.475, 0.026],
      [0.2, -0.475, 0.018],
      [0, 0.475, 0.026],
      [0.2, 0.475, 0.018],
      [0.35, 0, 0.034],
    ],
  },
};

export function drawSeal(ctx, w, h, side, symbol) {
  const both = side === 'both';
  const R = both ? Math.min(w, h) * 0.38 : Math.min(w * 0.86, h * 0.43);
  const cx = both ? w / 2 : side === 'left' ? w : 0;
  const s = SYMBOLS[symbol] || SYMBOLS.eye;
  const outline = new Path2D(s.o),
    detail = new Path2D(s.d);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  const bg = ctx.createRadialGradient(cx, h / 2, 0, cx, h / 2, Math.max(w, h) * 0.8);
  bg.addColorStop(0, '#12484a');
  bg.addColorStop(0.45, '#082b30');
  bg.addColorStop(1, '#031317');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.translate(cx, h / 2);
  ctx.scale(R, R);
  ctx.lineCap = ctx.lineJoin = 'round';
  const brass = ctx.createLinearGradient(0, -1, 0, 1);
  [
    [0, '#fff0b8'],
    [0.3, '#d3a04a'],
    [0.5, '#ffe49a'],
    [0.75, '#a8702c'],
    [1, '#f0c878'],
  ].forEach(([t, c]) => brass.addColorStop(t, c));
  ctx.strokeStyle = brass;

  const line = (width, alpha, path) => {
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    path ? ctx.stroke(path) : ctx.stroke();
  };
  const circle = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  };
  const glow = (color, blur) => {
    ctx.shadowColor = color;
    ctx.shadowBlur = R * blur;
  };

  // Concentric rings
  glow('#e9b95a', 0.05);
  for (const [r, lw, a] of [
    [1, 0.014, 1],
    [0.965, 0.004, 0.8],
    [0.85, 0.004, 0.8],
    [0.82, 0.01, 1],
    [0.68, 0.005, 0.7],
  ]) {
    circle(0, 0, r);
    line(lw, a);
  }
  glow('transparent', 0);

  // Graduated ticks
  ctx.beginPath();
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * TAU,
      r = i % 5 ? 0.945 : 0.92;
    ctx.moveTo(Math.cos(a) * 0.965, Math.sin(a) * 0.965);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  line(0.004, 0.75);

  // Interlaced guilloche
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 480; i++) {
      const a = (i / 480) * TAU,
        r = 0.75 + 0.05 * Math.cos(a * 24 + (k * TAU) / 4);
      ctx.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    line(0.004, 0.6);
  }

  // Beading
  ctx.fillStyle = brass;
  ctx.globalAlpha = 0.9;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    circle(Math.cos(a) * 0.885, Math.sin(a) * 0.885, i % 6 ? 0.007 : 0.015);
    ctx.fill();
  }

  // Mirrored emblem
  for (const m of [-1, 1]) {
    ctx.save();
    ctx.scale(m, 1);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b3438';
    ctx.fill(outline);

    ctx.save();
    ctx.clip(outline);
    ctx.beginPath();
    for (let y = -1.2; y < 0.7; y += 0.018) {
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(0.3, y + 0.08, 0.7, y + 0.42);
    }
    line(0.0035, 0.55);
    ctx.restore();

    glow('#ffc95e', 0.07);
    line(0.022, 1, outline);
    line(0.009, 0.95, detail);
    for (const [x, y, r] of s.j) {
      circle(x, y, r);
      ctx.fillStyle = '#062429';
      ctx.fill();
      line(0.009, 1);
      circle(x, y, r * 0.45);
      ctx.fillStyle = '#ffedb0';
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
