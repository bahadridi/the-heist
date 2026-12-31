// The printed door normally agrees with its stone surround. Only the
// matching experiment separates one layer of the painted illusion.
const colors = {
  mirror: ['#251a43', '#604e93', '#87e7ff'],
  library: ['#102f36', '#216661', '#b0f7da'],
  gallery: ['#451122', '#98283a', '#ffd18b'],
};
const gold = '#ebb95f',
  pale = '#fff0ae',
  dark = '#150f20',
  copper = '#8b542b';
const PI = Math.PI;
function line(c, x, y, u, v, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function disk(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * PI);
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
function star(c, x, y, r, fill, n = 4) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * PI) / n,
      b = i % 2 ? r * 0.27 : r;
    c.lineTo(b * Math.sin(a), b * Math.cos(a));
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.restore();
}
function halo(c, x, y, r, color) {
  const a = c.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, color);
  a.addColorStop(1, 'transparent');
  disk(c, x, y, r, a);
}
function brass(c, x, w) {
  const m = c.createLinearGradient(x, 0, x + w, 0);
  [copper, gold, pale, gold, copper].forEach((v, i) => m.addColorStop(i / 4, v));
  return m;
}
function arch(c, r) {
  c.beginPath();
  c.moveTo(-r, 431);
  c.arc(0, 172, r, -PI, 0);
  c.lineTo(r, 431);
}
function hinge(c, side, y, fake = false) {
  c.save();
  c.translate(side * 101, y);
  c.scale(-side, 1);
  const edge = fake ? '#ff8640' : copper,
    fill = fake ? '#fff6ac' : gold;
  if (fake) {
    c.shadowColor = '#ff5311';
    c.shadowBlur = 14;
  }
  c.fillStyle = edge;
  c.fillRect(-4, -14, 9, 28);
  c.fillStyle = fill;
  c.fillRect(-2, -12, 4, 24);
  for (const s of [-1, 1]) {
    c.fillRect(-4, s * 11 - 1, 8, 2);
    line(c, 2, s * 6, 36, 0, edge, 3);
  }
  line(c, 0, 0, 35, 0, fill, 5);
  for (const x of [9, 22]) disk(c, x, 0, 2, dark, edge);
  star(c, 36, 0, 8, fill);
  c.restore();
}
function crest(c, wing, jewel) {
  disk(c, 0, 0, 56, dark, brass(c, -56, 112), 4);
  for (let i = 0; i < 36; i++) {
    c.rotate(PI / 18);
    line(c, 0, -45, 0, -52, i % 3 === 0 ? pale : copper, i % 3 === 0 ? 2 : 1.2);
  }
  disk(c, 0, 0, 43, colors[wing][0], gold, 1.2);
  halo(c, 0, 0, 48, colors[wing][1]);
  if (wing === 'library') {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.fillStyle = jewel;
      c.beginPath();
      c.moveTo(1, 18);
      c.quadraticCurveTo(13, 11, 27, 13);
      c.lineTo(27, -18);
      c.quadraticCurveTo(13, -20, 1, -13);
      c.fill();
      for (const v of [-10, -4, 2]) line(c, 6, v + 1, 22, v - 2, '#266251', 1.7);
      c.restore();
    }
  } else if (wing === 'gallery') {
    c.save();
    c.rotate(0.58);
    for (const s of [-1, 1]) {
      c.fillStyle = jewel;
      c.beginPath();
      c.moveTo(s * 2, 15);
      c.quadraticCurveTo(s * 25, -4, 0, -32);
      c.fill();
      for (let j = 0; j < 4; j++) line(c, 2 * s, 14 - j * 6, 12 * s, 3 - j * 6, colors[wing][0], 1.5);
    }
    line(c, 0, -10, 0, 32, gold, 2.5);
    c.restore();
  } else {
    for (const s of [-1, 1]) {
      disk(c, s * 7, 0, 22, jewel);
      disk(c, s * 2, 0, 20, colors[wing][0]);
    }
    star(c, 0, 0, 16, pale);
  }
}
// Cache one destination at a time. All tests sample the same two drawings.
let cache;
function engrave(wing) {
  const [shade, light, jewel] = colors[wing];
  function layer(width, paint) {
    const page = document.createElement('canvas');
    page.width = width * 2;
    page.height = 1000;
    const c = page.getContext('2d');
    c.scale(2, 2);
    c.translate(width / 2, 0);
    paint(c);
    return page;
  }
  const wall = layer(1300, (c) => {
    c.fillStyle = '#101927';
    c.fillRect(-650, 0, 1300, 500);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      for (let i = 0; i < 8; i++) {
        const x = 135 + i * 68;
        c.fillStyle = i % 2 ? '#112a32' : '#13343a';
        c.fillRect(x, 0, 68, 430);
        for (let y = -20; y < 440; y += 45) {
          c.strokeStyle = '#3d5550';
          c.beginPath();
          c.ellipse(x + 34, y, 13, 21, 0, 0, PI * 2);
          c.stroke();
          star(c, x + 34, y, 8, '#4b675e');
        }
        for (const j of [0, 65]) line(c, x + j, 0, x + j, 430, '#715739', 1);
        c.fillStyle = '#201623';
        c.fillRect(x, 335, 68, 95);
        c.strokeStyle = '#805231';
        c.strokeRect(x + 4, 346, 57, 68);
      }
      line(c, 136, 333, 650, 333, gold, 3);
      c.restore();
    }
    const floor = c.createLinearGradient(0, 425, 0, 500);
    floor.addColorStop(0, '#52353a');
    floor.addColorStop(1, '#140f20');
    c.fillStyle = floor;
    c.fillRect(-650, 425, 1300, 75);
    for (let i = -12; i <= 12; i++) line(c, 48 * i, 425, 82 * i, 500, '#16131f', 2);
    for (const y of [430, 445, 474]) line(c, -650, y, 650, y, '#211929', 1.5);
    c.beginPath();
    c.moveTo(-82, 431);
    c.lineTo(82, 431);
    c.lineTo(147, 505);
    c.lineTo(-147, 505);
    c.fillStyle = '#741c30';
    c.fill();
    for (const s of [-1, 1]) line(c, s * 73, 431, s * 133, 505, copper, 2);
    halo(c, 0, 198, 310, '#582c29');
    arch(c, 137);
    c.fillStyle = dark;
    c.fill();
    for (const [r, color, width] of [
      [137, copper, 4],
      [132, gold, 2],
      [123, shade, 13],
      [114, gold, 4],
      [108, '#533523', 4],
    ]) {
      arch(c, r);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    for (let i = 0; i <= 30; i++) {
      const a = (PI * i) / 30;
      star(c, 123 * Math.cos(a), 172 - 123 * Math.sin(a), i % 3 === 0 ? 6 : 2, i % 3 === 0 ? gold : copper);
    }
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.fillStyle = brass(c, 115, 16);
      c.fillRect(115, 173, 16, 255);
      for (const x of [118, 121, 125, 128]) line(c, x, 186, x, 400, '#6d431e', 1);
      for (const [y, w] of [
        [172, 36],
        [181, 27],
        [409, 26],
        [420, 36],
        [430, 39],
      ]) {
        c.fillStyle = brass(c, 123 - w / 2, w);
        c.fillRect(123 - w / 2, y - 4, w, 8);
      }
      c.fillStyle = dark;
      c.fillRect(165, 211, 9, 76);
      line(c, 161, 260, 177, 260, gold, 4);
      line(c, 169, 232, 169, 260, gold, 4);
      c.fillStyle = '#ffcc76';
      c.fillRect(165, 217, 8, 25);
      c.restore();
    }
    disk(c, 0, 38, 20, dark, brass(c, -22, 44), 3);
    star(c, 0, 38, 15, jewel, 8);
    c.fillStyle = brass(c, -106, 212);
    c.fillRect(-106, 431, 212, 6);
    star(c, 0, 452, 12, gold);
  });
  const door = layer(220, (c) => {
    arch(c, 103);
    c.clip();
    c.fillStyle = shade;
    c.fillRect(-110, 0, 220, 434);
    halo(c, 0, 186, 228, light);
    for (let x = -96; x <= 96; x += 12) line(c, x, 50, x, 431, '#00000038', 1.5);
    for (const r of [86, 95]) {
      arch(c, r);
      c.strokeStyle = gold;
      c.lineWidth = r === 95 ? 2.5 : 1;
      c.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const a = (PI * i) / 14;
      line(c, 0, 172, 85 * Math.cos(a), 172 - 85 * Math.sin(a), copper, 1.2);
    }
    disk(c, 0, 172, 37, shade, gold, 1.5);
    disk(c, 0, 172, 29, dark, copper, 1);
    star(c, 0, 172, 24, jewel, 8);
    for (const y of [172, 192, 212, 323, 389, 419]) line(c, -85, y, 85, y, gold, 1.5);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) star(c, s * (9 + i * 11), 403, 4, gold);
      c.strokeStyle = copper;
      c.strokeRect(s * 78, 229, -s * 37, 75);
    }
    // Preserve an unbroken brass strap on the left only.
    for (const y of [210, 373]) hinge(c, -1, y);
    line(c, 0, 193, 0, 430, dark, 3);
    c.save();
    c.translate(0, 267);
    crest(c, wing, jewel);
    c.restore();
    disk(c, 0, 353, 18, dark, brass(c, -18, 36), 2.4);
    disk(c, 0, 349, 5, pale);
    line(c, 0, 350, 0, 362, pale, 4);
    line(c, -102, 428, 102, 428, pale, 4);
  });
  return { wing, wall, door };
}

export function drawDoor(ctx, w, h, offer, test, value, time = 0) {
  if (w <= 0 || h <= 0 || !offer) return;
  const c = ctx,
    wing = offer.wing;
  if (cache?.wing !== wing) cache = engrave(wing);
  const power = Math.max(0, Math.min(1, value || 0));
  const mismatch = test && test === offer.flaw ? Math.max(0, (power - 0.55) / 0.45) : 0;
  const reveal = mismatch * mismatch * (3 - 2 * mismatch);
  const shade = test === 'mirror' ? power : 0;
  const shift = test === 'library' ? power : 0;
  const zoom = test === 'gallery' ? power : 0;
  const scale = Math.min(w / 410, h / 500);
  c.save();
  c.fillStyle = '#0b0c18';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(scale, scale);
  c.translate(-19 * shift, -250);
  c.drawImage(cache.wall, -650, 0, 1300, 500);
  c.save();
  if (shift && mismatch) {
    // A parallax error at the foot of the door leaves the keystone still.
    const slip = 0.133 * reveal;
    c.transform(1, 0, slip, 1, -slip * 91, 0);
  }
  c.drawImage(cache.door, -110, 0, 220, 500);
  c.restore();
  if (shift && mismatch) {
    c.save();
    c.globalAlpha = reveal;
    line(c, -102, 427, -55, 427, '#f07634', 4);
    star(c, -81, 428, 10, pale);
    c.restore();
  }
  for (const s of [-1, 1]) {
    c.save();
    c.globalAlpha = 1 - shade;
    halo(c, s * 169, 209, 104, '#ff8c2280');
    halo(c, s * 169, 210, 34, '#ffda65');
    c.beginPath();
    c.ellipse(s * 169, 210, 4.4, 10 + Math.sin(5 * time + s * 2), s * 0.08, 0, PI * 2);
    c.fillStyle = '#fffae0';
    c.fill();
    c.restore();
  }
  if (shade) {
    c.save();
    c.globalAlpha = 0.7 * shade;
    c.fillStyle = '#070d28';
    c.fillRect(-650, 0, 1300, 500);
    c.restore();
    for (const s of [-1, 1]) {
      const lit = s === -1 ? shade : reveal;
      if (!lit) continue;
      c.save();
      c.globalAlpha = lit;
      for (const y of [210, 373]) hinge(c, s, y, true);
      c.restore();
    }
  }
  if (zoom) {
    const y = 366 - 99 * zoom,
      r = 98,
      mag = 1 + 0.27 * zoom;
    c.save();
    c.globalAlpha = zoom;
    c.save();
    disk(c, 0, y, r, '#070e1c');
    c.clip();
    c.translate(0, y);
    c.scale(mag, mag);
    c.translate(0, -y);
    const gap = reveal * 15;
    for (const s of [-1, 1]) {
      c.drawImage(cache.door, s < 0 ? 0 : 220, 0, 220, 1000, s < 0 ? -110 - gap : gap, 0, 110, 500);
    }
    if (reveal) {
      c.shadowBlur = 10;
      c.shadowColor = '#ffa044';
      for (const s of [-1, 1]) line(c, s * gap, 135, s * gap, 385, gold, 2 * reveal);
    }
    c.restore();
    disk(c, 0, y, r, null, dark, 10);
    disk(c, 0, y, r, null, brass(c, -r, 2 * r), 5);
    line(c, 69, y + 69, 126, y + 126, dark, 18);
    line(c, 70, y + 70, 125, y + 125, brass(c, 60, 77), 11);
    c.restore();
  }
  const vignette = c.createRadialGradient(0, 254, 180, 0, 254, 363);
  vignette.addColorStop(0, '#07071200');
  vignette.addColorStop(1, '#0b0c18');
  c.fillStyle = vignette;
  c.fillRect(-650, 0, 1300, 500);
  c.restore();
}
