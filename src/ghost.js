// A travelling spectre. Streamlines curl behind a translucent hood.
// The same seed keeps grain coherent when the animation changes phones.
const tau = 2 * Math.PI;
const fract = (x) => x - Math.floor(x);
function ellipse(c, x, y, a, b, color, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, a, b, angle, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function aura(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  ellipse(c, x, y, r, r, g);
}
function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? r * 0.18 : r;
    c.lineTo(x + d * Math.cos((i * tau) / 8), y + d * Math.sin((i * tau) / 8));
  }
  c.closePath();
  c.fillStyle = '#fffbd0';
  c.fill();
}
function relic(c, item, time) {
  c.save();
  c.translate(59, -3 + Math.sin(time * 4) * 3);
  aura(c, 0, 0, 50, '#080718');
  aura(c, 0, 0, 40, item === 'key' ? '#ffb32699' : '#f0005566');
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (item === 'key') {
    c.rotate(0.55 + 0.08 * Math.sin(time * 4));
    for (const [stroke, width] of [
      ['#421c09', 10],
      ['#ffb117', 7],
      ['#ffee75', 3],
    ]) {
      c.beginPath();
      c.arc(0, -21, 13, 0, tau);
      c.moveTo(0, -8);
      c.lineTo(0, 30);
      c.moveTo(0, 28);
      c.lineTo(13, 28);
      c.lineTo(13, 25);
      c.moveTo(0, 16);
      c.lineTo(9, 16);
      c.moveTo(-5, -2);
      c.lineTo(5, -2);
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
    star(c, -10, -29, 8 + 2 * Math.sin(6 * time));
  } else {
    c.rotate(0.24);
    c.strokeStyle = '#a7f087';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -9);
    c.quadraticCurveTo(4, 8, -3, 31);
    c.stroke();
    ellipse(c, -9, 10, 14, 6, '#61c55e', 0.58);
    ellipse(c, 11, 17, 14, 6, '#99e867', -0.64);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const a = ((i + j * 0.42) * tau) / 6,
          r = 16 - j * 6;
        ellipse(
          c,
          Math.cos(a) * r,
          Math.sin(a) * r - 15,
          11 - j * 2,
          9 - j * 2,
          [
            ['#94113b', '#fa224f'],
            ['#cc0035', '#ff5264'],
            ['#9a052c', '#ff3459'],
          ][j][i % 2],
          a + 1,
        );
      }
    ellipse(c, 0, -15, 4, 4, '#750329');
    star(c, 14, -30, 7);
  }
  c.restore();
}
export function drawGhost(c, w, h, progress, item, time) {
  const scale = Math.min(h / 155, w / 345);
  const x = -105 * scale + progress * (w + 340 * scale) - 93 * scale * Math.sin(progress * Math.PI);
  const y = 5 * Math.sin(time * 3.8);
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(x, h / 2 + y * scale);
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  aura(c, -5, 0, 77, '#32d8ee88');
  // Wind curls the hem. Each strand has a phase offset across its width.
  const wave = (u, a) =>
    a * (31 - 22 * u) + 8 + u * (13 * Math.sin(u * 9 - time * 4 + a) + 10 * Math.cos(time * 3 + 4 * u + a * 2));
  for (let i = 0; i < 28; i++) {
    const a = i / 13.5 - 1,
      len = 105 + 66 * Math.cos(a * 4 + time * 0.8) + 35;
    c.beginPath();
    c.moveTo(8, 11 + a * 29);
    for (let j = 0; j <= 32; j++) {
      const u = j / 32;
      c.lineTo(-9 - u * len, wave(u, a));
    }
    c.strokeStyle = i % 6 === 0 ? '#bdffff80' : i % 2 ? '#55cced41' : '#aaaaff37';
    c.lineWidth = i % 6 === 0 ? 1 : 6;
    c.stroke();
  }
  // Cloak, cowl and dark hollow face.
  c.beginPath();
  c.moveTo(27, -19);
  c.bezierCurveTo(25, -65, -18, -72, -33, -35);
  c.bezierCurveTo(-45, -7, -48, 3, -76, 14);
  c.bezierCurveTo(-26, 7, -34, 55, 8, 40);
  c.quadraticCurveTo(25, 25, 15, -10);
  c.closePath();
  const shade = c.createLinearGradient(-48, 18, 22, -40);
  shade.addColorStop(0, '#33bbe400');
  shade.addColorStop(0.6, '#67e8f9c4');
  shade.addColorStop(1, '#edffff');
  c.fillStyle = shade;
  c.fill();
  c.lineWidth = 1.8;
  c.strokeStyle = '#acfffeb0';
  c.stroke();
  ellipse(c, 7, -28, 17, 23, '#173050', -0.34);
  ellipse(c, 10, -26, 15, 20, '#06182b', -0.34);
  for (const ex of [6, 19]) {
    aura(c, ex, -29, 10, '#50faffcc');
    ellipse(c, ex, -29, 2.5, 4.4, '#fff');
  }
  // Spectral dust travelling backward relative to the apparition.
  for (let i = 1; i < 355; i++) {
    const u = fract(i * 0.618034 + time * 0.5),
      a = 2 * fract(i * 0.41421) - 1;
    const px = 10 - u * u * 219,
      py = wave(u, a) + a * 18 - 9 * Math.sin(i);
    if (px > -8 && py < -9) continue;
    c.globalAlpha = (1 - u) * 0.86;
    if (i % 32 === 0) star(c, px, py, 5);
    else {
      c.fillStyle = i % 3 ? '#beffff' : '#ad92ff';
      c.fillRect(px, py, 1 + (i % 3), 1 + (i % 2));
    }
  }
  c.globalAlpha = 1;
  c.beginPath();
  c.moveTo(-3, 1);
  c.quadraticCurveTo(13, 25, 44, 7 + Math.sin(time * 4) * 3);
  c.strokeStyle = '#72dffabb';
  c.lineWidth = 12;
  c.stroke();
  c.strokeStyle = '#d6ffff';
  c.lineWidth = 2;
  c.stroke();
  if (item) relic(c, item, time);
  c.restore();
}
