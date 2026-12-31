// Four framed optical demonstrations. The paint and hit test share one
// layout, and the trial clock, seed and answer always come from the caller.
const TAU = 2 * Math.PI;
const ink = '#111426',
  gold = '#efb666',
  ivory = '#fff3b7',
  brass = '#926036';
const clamp = (n) => Math.max(0, Math.min(1, n));

function rng(seed) {
  let n = (seed | 0) ^ 0xa53d19ef;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, rand) {
  for (let i = items.length - 1; i; --i) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function frames(w, h) {
  const cols = w >= h * 2.14 ? 4 : 2;
  const rows = 4 / cols;
  const gap = Math.min(w / cols, h / rows) * 0.045;
  const width = (w - gap * (cols + 1)) / cols,
    height = (h - gap * (rows + 1)) / rows;
  return Array.from({ length: 4 }, (_, i) => ({
    x: gap + (i % cols) * (width + gap),
    y: gap + Math.floor(i / cols) * (height + gap),
    width,
    height,
  }));
}

export function hitSpectacle(w, h, x, y) {
  return frames(w, h).findIndex((r) => x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height);
}

function paint(c, fill, stroke, width = 1) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function path(c, points, fill, stroke, width) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  if (fill) c.closePath();
  paint(c, fill, stroke, width);
}
function oval(c, x, y, w, h, fill, stroke, width, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, TAU);
  paint(c, fill, stroke, width);
}
function box(c, x, y, w, h, r, fill, stroke, width) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(c, fill, stroke, width);
}
function star(c, x, y, r, fill, count = 4) {
  const p = [];
  for (let i = 0; i < 2 * count; i++) {
    const a = (TAU * i) / (count * 2),
      rad = i % 2 ? r * 0.28 : r;
    p.push(x + rad * Math.sin(a), y - rad * Math.cos(a));
  }
  path(c, p, fill);
}
function linear(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function metal(c, x, w) {
  return linear(c, x, 0, x + w, 0, '#92512d', gold, ivory, '#cb7932', gold, '#764225');
}
function gleam(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  oval(c, x, y, r, r, g);
}

// Brass corner fans and bevels sit outside the image aperture.
function border(c, w, h) {
  const trim = linear(c, 0, 0, w, h, gold, '#744125', ivory, brass, gold);
  box(c, 3, 3, w - 6, h - 6, 17, null, trim, 3.5);
  box(c, 9, 9, w - 18, h - 18, 12, null, '#cf9c5a', 1.5);
  for (const x of [0, w])
    for (const y of [0, h]) {
      c.save();
      c.translate(x, y);
      c.scale(x ? -1 : 1, y ? -1 : 1);
      path(c, [5, 36, 5, 16, 14, 5, 36, 5, 19, 16, 16, 19], ink, gold, 1.5);
      star(c, 14, 14, 6, ivory);
      c.restore();
    }
}
function stage(c, w, h, tint) {
  c.fillStyle = linear(c, 0, 0, 0, h, '#121328', tint, '#080b18');
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  for (let i = 0; i < 36; i++) {
    c.rotate(TAU / 36);
    path(c, [0, 0, -24, -240, 0, -240], '#fff1be07');
  }
  for (const v of [78, 84, 120, 125]) oval(c, 0, 0, v, v, null, '#f9dd9a39', 1);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = s * (w / 2 - 25 - j * 8),
        y = (j - 2) * 36;
      if (Math.abs(x) > 82) star(c, x, y, j === 2 ? 8 : 4, '#f0cf8166');
    }
  }
  c.restore();
}

// Illustrated props are centred in a 200-unit square. Animation never
// changes the distractors. Only the server's chosen prop flips state.
function watch(c, variation, altered) {
  const body = metal(c, -70, 140);
  oval(c, 0, -74, 17, 17, null, body, 6);
  box(c, -14, -76, 28, 21, 6, body, ink, 2);
  c.translate(0, 12);
  oval(c, 0, 0, 74, 74, body, ink, 3);
  oval(c, 0, 0, 65, 65, ink, gold, 2);
  oval(c, 0, 0, 60, 60, '#ffe7ae', brass, 3);
  for (let i = 0; i < 60; i++) {
    c.rotate(TAU / 60);
    path(c, [0, -57, 0, i % 5 ? -54 : -47], null, ink, i % 5 ? 1 : 3.6);
  }
  oval(c, 0, 0, 41, 41, null, '#ce9e4b', 1.25);
  star(c, 0, 0, 39, '#efc883', 12);
  for (const s of [-1, 1]) star(c, s * 32, 0, 6, brass);
  c.rotate((TAU / 12) * ((variation % 3) - 1));
  // Both hands pivot together, like the movement of a struck clock.
  if (altered) c.rotate(Math.PI);
  path(c, [0, 9, -8, -37, -3, -51, 3, -37], ink, ink, 2);
  path(c, [0, 2, 24, -25, 35, -20, 29, -12], '#ad2530', ink, 2);
  oval(c, 0, 0, 7, 7, gold, ink, 3);
}
function diadem(c, variation, altered) {
  const band = metal(c, -84, 168);
  const stones = ['#40f6ff', '#ffde63', '#ed1c4e', '#483ee0'];
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    oval(c, 26, -5, 44, 51, '#7d1742', band, 6, -0.25);
    for (const x of [24, 43]) {
      c.beginPath();
      c.moveTo(x, 28);
      c.quadraticCurveTo(x + 26, -44, 5, -52);
      paint(c, null, band, 6);
    }
    for (const [x, y] of [
      [78, -24],
      [49, -39],
      [0, -58],
    ]) {
      path(c, [x - 16, 29, x, y, x + 7, 0, x + 10, 27], band, brass, 2);
      oval(c, x, y, 6, 6, '#ffeec2', gold, 2);
    }
    c.restore();
  }
  star(c, 0, -65, 22, ivory, 5);
  box(c, -71, 12, 142, 44, 10, band, ink, 3);
  box(c, -66, 24, 132, 19, 8, '#401226', brass, 2);
  for (let x = -55; x <= 55; x += 11) oval(c, x, 34, 4, 4, ivory, gold);
  const jewel = stones[(variation + (altered ? 2 : 0)) % 4];
  const shape = [0, -32, 32, 2, 0, 53, -32, 2];
  path(c, shape, '#0c1428', band, 8);
  path(c, [0, -26, 26, 3, 0, 45, -26, 3], jewel);
  path(c, [0, -26, 26, 3, 0, 45, 7, 3], '#00000075');
  path(c, [-26, 3, 0, -26, -7, 3, 0, 45], '#ffffff5e');
  star(c, -8, -4, 9, '#fff');
}
function hat(c, variation, altered) {
  const band = ['#ab2447', '#137475', '#684390'][variation % 3];
  const felt = linear(c, -54, 0, 54, 0, '#050811', '#394064', '#10152a', '#090c1a');
  c.translate(0, 12);
  c.rotate(((variation % 3) - 1) * 0.09);
  oval(c, 0, 39, 84, 25, ink, gold, 3);
  path(c, [-54, -62, 54, -62, 44, 39, -44, 39], felt, gold, 2);
  oval(c, 0, -62, 54, 13, '#303147', gold, 3);
  box(c, -46, 7, 92, 32, 5, band, gold, 2);
  oval(c, 0, 40, 44, 8, band, gold, 1);
  c.scale(altered ? -1 : 1, 1);
  c.translate(31, 25);
  c.rotate(0.44);
  c.beginPath();
  c.moveTo(0, 5);
  c.bezierCurveTo(-48, -47, 3, -100, 9, -104);
  c.bezierCurveTo(18, -92, 27, -50, 0, 5);
  paint(c, '#ffdec2', brass, 2);
  for (let j = 0; j < 7; j++) {
    const y = -12 - j * 10,
      x = -y * 0.085;
    path(c, [x - 14, y - 9, x, y, x + 13, y - 13], null, '#be783f', 1.8);
  }
  path(c, [0, 3, 8, -97], null, ivory, 3);
  oval(c, 0, 0, 13, 13, metal(c, -13, 26), ink, 2);
  star(c, 0, 0, 9, '#fff');
}
function lamp(c, variation, altered) {
  const shade = ['#e73138', '#fdab20', '#10c8cd', '#ad6cff'][(variation + (altered ? 2 : 0)) % 4];
  const stem = metal(c, -12, 24);
  gleam(c, 0, -7, 96, shade + '88');
  oval(c, 0, 70, 50, 12, metal(c, -50, 100), ink, 2);
  box(c, -7, 4, 14, 66, 6, stem, brass, 2);
  for (const y of [15, 47, 61]) oval(c, 0, y, 15, 8, stem, brass, 2);
  path(c, [37, 0, 37, 45], null, gold, 2);
  oval(c, 37, 46, 4, 7, ivory, gold);
  oval(c, 0, -71, 7, 9, gold, brass, 2);
  path(c, [-41, -64, 41, -64, 79, 8, -79, 8], shade, gold, 3);
  for (let j = 0; j < 10; j++) {
    const x = -40 + j * 8;
    path(c, [x, -63, x + 8, -63, 2 * x + 16, 8, 2 * x, 8], j % 2 ? '#ffffff21' : '#00000020');
    oval(c, 2 * x + 8, 9, 8, 8, shade, gold, 2);
    oval(c, 2 * x + 8, 19, 2.5, 4, ivory);
  }
  path(c, [-48, -50, 48, -50], null, ivory, 3);
  star(c, 0, -20, 16, ivory, 8);
}
const props = [watch, diadem, hat, lamp];
const tones = ['#183846', '#253365', '#682035', '#104346'];

// A motion-defined contour. At any one time every point is sampled from
// one of two independent identically distributed noise strips. No tint,
// alpha or outline leaks the figure in a still. The two strips stream in
// opposite directions. Only their relative velocity reveals the boundary.
function noise(seed, width, height) {
  const random = rng(seed);
  // Keep dots large enough to track on a small phone. Subpixel noise
  // aliases on low-DPI screens and destroys the motion correspondence.
  const nx = Math.min(312, Math.max(42, Math.round(width / 1.5)));
  const ny = Math.min(200, Math.max(42, Math.round(height / 1.5)));
  const surface = document.createElement('canvas');
  surface.width = nx;
  surface.height = ny;
  const ctx = surface.getContext('2d');
  const image = ctx.createImageData(nx, ny);
  const data = new Uint32Array(image.data.buffer);
  const palette = new Uint32Array(
    new Uint8Array([
      11, 21, 43, 255, 18, 53, 82, 255, 23, 97, 124, 255, 63, 157, 167, 255, 151, 220, 223, 255, 82, 171, 190,
      255, 41, 117, 153, 255, 13, 40, 68, 255,
    ]).buffer,
  );
  const strip = () => Uint32Array.from({ length: nx * ny }, () => palette[(random() * 8) | 0]);
  const back = strip(),
    front = strip();
  // Draw the same outline for the accessibility reveal but never sample a
  // partially blended edge in the moving noise.
  const figure = new Path2D();
  figure.moveTo(-43, -7);
  figure.bezierCurveTo(-44, -70, 43, -70, 43, -7);
  figure.bezierCurveTo(43, 12, 46, 27, 51, 44);
  for (let x = 51; x > -50; x -= 34) figure.quadraticCurveTo(x - 17, 24, x - 34, 44);
  figure.quadraticCurveTo(-43, 17, -43, -7);
  figure.closePath();
  for (const x of [-15, 15]) {
    figure.moveTo(x + 7, -12);
    figure.ellipse(x, -12, 7, 11, 0, 0, TAU);
  }
  figure.moveTo(6, 10);
  figure.ellipse(0, 10, 6, 8, 0, 0, TAU);
  const maskSize = Math.ceil(Math.min(nx, ny) * 0.7);
  ctx.save();
  ctx.translate(maskSize / 2, maskSize / 2);
  ctx.scale(maskSize / 104, maskSize / 104);
  ctx.fill(figure, 'evenodd');
  ctx.restore();
  const mask = ctx.getImageData(0, 0, maskSize, maskSize).data;
  let last = -1;
  return (c, w, h, t, target, reveal) => {
    const tick = Math.floor(t * 30);
    const angle = tick * 0.053 + (seed % 11);
    const px = Math.round((nx - maskSize) * (0.5 + 0.27 * Math.sin(angle)));
    const py = Math.round((ny - maskSize) * (0.5 + 0.21 * Math.sin(angle * 1.63)));
    if (last !== tick) {
      const offset = Math.floor(tick * Math.max(1, Math.min(nx, ny) / 94)) % nx;
      const direction = seed & 1 ? offset : nx - offset;
      for (let y = 0; y < ny; y++) {
        const row = nx * y,
          dy = y - py;
        for (let x = 0; x < nx; x++) {
          const dx = x - px;
          const inFigure =
            target &&
            dx >= 0 &&
            dx < maskSize &&
            dy >= 0 &&
            dy < maskSize &&
            mask[(dy * maskSize + dx) * 4 + 3] >= 128;
          data[row + x] = inFigure
            ? front[row + ((x + direction) % nx)]
            : back[row + ((x + nx - direction) % nx)];
        }
      }
      ctx.putImageData(image, 0, 0);
      last = tick;
    }
    c.imageSmoothingEnabled = false;
    c.drawImage(surface, 0, 0, w, h);
    if (target && reveal) {
      c.save();
      c.translate(((px + maskSize / 2) * w) / nx, ((py + maskSize / 2) * h) / ny);
      c.scale((maskSize * w) / nx / 104, (maskSize * h) / ny / 104);
      c.fillStyle = 'rgba(255,244,191,.94)';
      c.fill(figure, 'evenodd');
      c.lineWidth = 3;
      c.strokeStyle = '#392744';
      c.stroke(figure);
      c.restore();
    }
  };
}

const gray = (g) => 'rgb(' + g + ',' + g + ',' + g + ')';

// The sample slides over the centre square without a bottom bevel. When
// the two RGB values agree there is literally no edge between the paints.
function checker(c, w, h, value, sample, light, compare, side) {
  const x = w / 2,
    y = h * 0.595;
  const tile = Math.min(w * 0.344, h * 0.362);
  const left = x - tile / 2,
    top = y - tile / 2;
  const a = light ? 225 : 47,
    b = light ? 127 : 14;
  c.fillStyle = gray(a);
  c.fillRect(0, 0, w, h);
  const columns = Math.ceil(w / (2 * tile)),
    rows = Math.ceil(h / (2 * tile)) + 1;
  for (let j = -rows; j <= rows; j++)
    for (let i = -columns; i <= columns; i++) {
      if ((i + j) % 2 === 0) {
        c.fillStyle = gray(b);
        c.fillRect(left + i * tile, top + j * tile, tile + 1, tile + 1);
      }
    }
  // The projected shadow is drawn before the test chip. No atmospheric
  // overlay, texture or lighting ever touches the flat comparison areas.
  c.save();
  c.translate(x, 0);
  c.scale(side, 1);
  const shade = linear(c, -0.15 * w, 0, 0.36 * w, 0.84 * h, '#10075d18', '#060819b5');
  const far = light ? tile * 0.78 : -tile * 0.75;
  path(c, [far + tile * 0.35, 0, w * 0.7, 0, w * 0.7, h, far - tile * 0.56, h], shade);
  const px = w * 0.39;
  const cylinder = linear(
    c,
    px - tile * 0.27,
    0,
    px + tile * 0.27,
    0,
    '#164249',
    '#5cc0ad',
    '#1d665f',
    '#081f2c',
  );
  oval(c, px, tile * 0.93, tile * 0.26, tile * 0.1, cylinder);
  box(c, px - tile * 0.26, tile * 0.52, tile * 0.52, tile * 0.41, 0, cylinder);
  oval(c, px, tile * 0.52, tile * 0.26, tile * 0.1, '#8fd3bd', '#174249', 1.5);
  c.restore();
  c.fillStyle = gray(value);
  c.fillRect(left, top, tile, tile);
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      c.save();
      c.translate(x + s * (tile / 2 + 3), y + q * (tile / 2 + 3));
      c.scale(-s, -q);
      path(c, [0, 14, 0, 0, 14, 0], null, ink, 6);
      path(c, [0, 14, 0, 0, 14, 0], null, ivory, 3);
      c.restore();
    }
  const sw = tile * 0.72;
  const bottom = top - tile * 0.26 + compare * tile * 0.88;
  const cap = bottom - tile * 0.52;
  for (const s of [-1, 1]) path(c, [x + s * sw * 0.36, 6, x + s * sw * 0.36, cap], null, brass, 2.5);
  c.fillStyle = gray(sample);
  c.fillRect(x - sw / 2, cap, sw, bottom - cap);
  box(c, x - sw / 2 - 4, cap - 6, sw + 8, 9, 3, metal(c, x - sw / 2, sw), ink, 1.8);
  star(c, x, cap - 1, 7, ivory);
}

function drawing(width, height, render) {
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(width * 1.7);
  layer.height = Math.ceil(height * 1.7);
  const c = layer.getContext('2d');
  c.scale(layer.width / width, layer.height / height);
  c.lineJoin = c.lineCap = 'round';
  render(c);
  return layer;
}

function makeArt(w, h, trial, scale) {
  const random = rng(trial.seed);
  const order = shuffle([0, 1, 2, 3], random);
  const orientations = shuffle([true, false, true, false], random);
  const sample = 119 + Math.floor(random() * 22);
  const offsets = shuffle([-26, 26, random() < 0.5 ? -52 : 52], random);
  const rim = drawing(w, h, (c) => border(c, w, h));
  const panes = order.map((p, i) => {
    const target = i === trial.target;
    const initial = Math.floor(random() * 120);
    if (trial.kind === 'motion') {
      const move = noise((trial.seed | 0) ^ Math.imul(i + 1, 0x41c64e6d), w * scale, h * scale);
      return (c, t, trial) => move(c, w, h, t, target, trial.reveal === true);
    }
    if (trial.kind === 'shade') {
      const value = target ? sample : sample + offsets.pop();
      const side = random() < 0.5 ? 1 : -1;
      return (c, t, trial) => checker(c, w, h, value, sample, orientations[i], clamp(trial.compare || 0), side);
    }
    const paintObject = (changed) =>
      drawing(w, h, (c) => {
        stage(c, w, h, tones[p]);
        c.save();
        c.translate(w / 2, h / 2);
        const k = Math.min(w, h) / 224;
        c.scale(k, k);
        const altered = Boolean(initial % 2) !== changed;
        props[p](c, initial >> 1, altered);
        c.restore();
      });
    const original = paintObject(false);
    const swapped = target ? paintObject(true) : original;
    return (c, t, trial) => c.drawImage(trial.phase === 'answer' ? swapped : original, 0, 0, w, h);
  });
  const veil =
    trial.kind === 'change' &&
    drawing(w, h, (c) => {
      c.fillStyle = linear(c, 0, 0, w, h, '#211529', '#761731', '#30152e');
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 10; j++) {
        const fold = w / 10;
        c.fillStyle = linear(c, j * fold, 0, (j + 1) * fold, 0, '#100a2199', '#ef6d5d22', '#100a2199');
        c.fillRect(j * fold, 0, fold, h);
      }
      oval(c, w / 2, h / 2, 35, 35, ink, gold, 2);
      path(c, [w / 2 - 24, h / 2, w / 2, h / 2 + 13, w / 2 + 24, h / 2], null, gold, 4);
      for (let i = -2; i <= 2; i++)
        path(
          c,
          [w / 2 + 8 * i, h / 2 + 13 - 4 * Math.abs(i), w / 2 + 11 * i, h / 2 + 20 - 4 * Math.abs(i)],
          null,
          gold,
          2,
        );
      star(c, w / 2, h / 2 - 11, 11, ivory);
    });
  return (c, i, t, state) => {
    c.save();
    box(c, 9, 9, w - 18, h - 18, 12);
    c.clip();
    if (veil && state.phase === 'veil') c.drawImage(veil, 0, 0, w, h);
    else panes[i](c, t, state);
    c.restore();
    c.drawImage(rim, 0, 0, w, h);
  };
}

let art, lastKey;
export function drawSpectacle(ctx, w, h, trial, time = 0) {
  if (!trial || !(w > 0 && h > 0)) return;
  const slots = frames(w, h),
    scale = Math.min(slots[0].height, slots[0].width) / 220;
  const key = [w, h, trial.kind, trial.seed, trial.target].join(':');
  if (key !== lastKey) {
    art = makeArt(slots[0].width / scale, slots[0].height / scale, trial, scale);
    lastKey = key;
  }
  ctx.save();
  ctx.fillStyle = '#090d1b';
  ctx.fillRect(0, 0, w, h);
  slots.forEach((r, i) => {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(scale, scale);
    ctx.lineJoin = ctx.lineCap = 'round';
    art(ctx, i, time, trial);
    ctx.restore();
  });
  ctx.restore();
}
