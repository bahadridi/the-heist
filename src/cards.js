// Everything drawn by hand on canvas: clue cards (with the flaw a lie leaves), mask icons, painted words, brass plates.
import { TRAITS, CLUES } from './shared.js';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, SERIF = '"Palatino Linotype",Palatino,Georgia,serif', INK = '#2a1d16', RED = '#8a1f2c';
export const METAL = [['#eef2f8', '#9aa6b8', '#4d5768'], ['#ffe39a', '#d79a32', '#7a4a10']], NEUTRAL = ['#d9c3a2', '#a88a68', '#5a4430'];
export const word = (trait, value) => TRAITS[trait][value];
// look: [metal, mouth, crack], undefined parts are left out
export function drawMask(x, cx, cy, r, [metal, mouth, crack]) {
  const [hi, mid, lo] = metal === undefined ? NEUTRAL : METAL[metal]; x.save(); x.translate(cx, cy); x.scale(r / 100, r / 100); x.lineJoin = 'round';
  const g = x.createLinearGradient(-70, -80, 70, 90); g.addColorStop(0, hi); g.addColorStop(0.45, mid); g.addColorStop(1, lo); x.fillStyle = g; x.strokeStyle = '#1c120c'; x.lineWidth = 5;
  for (const [a, b, h] of [[-52, -30, -128], [-13, 13, -142], [30, 52, -128]]) { if (crack && a === 30) { x.beginPath(); x.moveTo(28, -72); x.lineTo(33, -92); x.lineTo(42, -82); x.lineTo(54, -88); x.lineTo(58, -60); x.closePath(); x.fill(); x.stroke(); continue; } x.beginPath(); x.moveTo(a - 6, -62); x.lineTo((a + b) / 2, h); x.lineTo(b + 6, -62); x.closePath(); x.fill(); x.stroke(); }
  x.beginPath(); x.moveTo(0, -84); x.bezierCurveTo(62, -84, 78, -36, 70, 8); x.bezierCurveTo(62, 60, 30, 96, 0, 98); x.bezierCurveTo(-30, 96, -62, 60, -70, 8); x.bezierCurveTo(-78, -36, -62, -84, 0, -84); x.fill(); x.stroke();
  x.fillStyle = '#120c0a'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 29, -10, 17, 9, s * 0.2, 0, 7); x.fill(); }
  x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#120c0a'; x.beginPath(); if (mouth === undefined) { x.moveTo(-24, 48); x.lineTo(24, 48); } else if (mouth) { x.moveTo(-34, 36); x.quadraticCurveTo(0, 74, 34, 36); } else { x.moveTo(-32, 62); x.quadraticCurveTo(0, 30, 32, 62); } x.stroke();
  if (mouth === 0) { x.fillStyle = '#4f86b8'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 32, 6); x.quadraticCurveTo(s * 32 + 11, 28, s * 32, 32); x.quadraticCurveTo(s * 32 - 11, 28, s * 32, 6); x.fill(); } }
  if (crack) { x.lineWidth = 6; x.strokeStyle = '#120c0a'; x.beginPath(); x.moveTo(44, -72); x.lineTo(30, -46); x.lineTo(46, -28); x.lineTo(14, 14); x.lineTo(28, 26); x.lineTo(8, 60); x.stroke(); }
  x.restore();
}
export function maskIcon(look, size = 72) { const [c, x] = canvas(size * 2, size * 2); drawMask(x, size, size * 1.16, size * 0.74, look); return c; }
const SUIT = { spade(x) { x.moveTo(0, -12); x.bezierCurveTo(14, 0, 12, 11, 2, 7); x.lineTo(5, 13); x.lineTo(-5, 13); x.lineTo(-2, 7); x.bezierCurveTo(-12, 11, -14, 0, 0, -12); }, heart(x) { x.moveTo(0, 12); x.bezierCurveTo(-18, -2, -10, -15, 0, -5); x.bezierCurveTo(10, -15, 18, -2, 0, 12); }, diamond(x) { x.moveTo(0, -13); x.lineTo(9, 0); x.lineTo(0, 13); x.lineTo(-9, 0); }, club(x) { for (const [a, b] of [[0, -6], [-6, 3], [6, 3]]) { x.moveTo(a + 6, b); x.arc(a, b, 6, 0, 7); } x.moveTo(-4, 13); x.lineTo(0, 0); x.lineTo(4, 13); } }, suits = ['spade', 'heart', 'club', 'diamond'];
const suit = (x, k, cx, cy, s, flip) => { x.save(); x.translate(cx, cy); if (flip) x.rotate(Math.PI); x.scale(s, s); x.fillStyle = k % 2 ? RED : INK; x.beginPath(); SUIT[suits[k]](x); x.fill(); x.restore(); };
// What a lie gets wrong: 0 the shadow, 1 the corners, 2 the moon in the water, 3 the fingers
export const FLAWS = ['The cup\'s shadow fell toward the candle', 'The corners didn\'t match', 'The moon in the water was turned around', 'The hand had six fingers'];
export function clueCard(id, { trait, value, flaw }) {
  const [c, x] = canvas(460, 640), k = CLUES.indexOf(id) % 4; x.lineJoin = x.lineCap = 'round';
  const bg = x.createRadialGradient(230, 280, 80, 230, 320, 430); bg.addColorStop(0, '#efe3c6'); bg.addColorStop(1, '#c9b48a'); x.fillStyle = bg; x.fillRect(0, 0, 460, 640);
  for (let i = 0; i < 260; i++) { const a = (i * 137.5) % 460, b = (i * 211.7) % 640; x.fillStyle = i % 2 ? 'rgba(90,60,30,.06)' : 'rgba(255,250,230,.1)'; x.fillRect(a, b, 1 + i % 5, 1 + i % 3); }
  x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(14, 14, 432, 612); x.lineWidth = 1; x.strokeRect(20, 20, 420, 600);
  suit(x, k, 44, 50, 1.35); suit(x, flaw === 1 ? (k + 2) % 4 : k, 416, 590, 1.35, true);
  x.textAlign = 'center'; x.fillStyle = INK; x.font = `600 27px ${SERIF}`; x.fillText('The real mask is', 230, 62); x.fillStyle = RED; x.font = `700 54px ${SERIF}`; x.fillText(word(trait, value), 230, 112);
  const look = []; look[trait] = value; if (trait !== 2) look[2] = 0; drawMask(x, 214, 288, 104, look);
  // moon and pool
  const moon = (y, flip, wave) => { x.save(); x.translate(388, y); if (flip) x.scale(-1, 1); if (wave) x.scale(1, -0.62); x.fillStyle = wave ? '#cfd8e2' : '#f4efd9'; x.beginPath(); x.arc(0, 0, 21, -1.15, 1.15); x.arc(-9, 0, 21, 0.95, -0.95, true); x.fill(); x.restore(); };
  x.fillStyle = '#27344c'; x.fillRect(350, 166, 76, 92); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(350, 166, 76, 92); moon(212, false); x.fillStyle = '#34465e'; x.beginPath(); x.ellipse(388, 318, 44, 24, 0, 0, 7); x.fill(); x.stroke(); moon(318, flaw === 2, true); x.strokeStyle = 'rgba(200,215,230,.45)'; x.lineWidth = 1.5; for (const y of [310, 326]) { x.beginPath(); x.moveTo(358, y); x.lineTo(374, y + 1); x.moveTo(406, y); x.lineTo(419, y - 1); x.stroke(); }
  // table, candle, cup and its shadow
  x.fillStyle = '#8a6844'; x.beginPath(); x.moveTo(30, 548); x.lineTo(268, 548); x.lineTo(292, 586); x.lineTo(30, 586); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.5; x.stroke();
  const s = flaw === 0 ? -1 : 1; x.fillStyle = 'rgba(30,16,8,.6)'; x.beginPath(); x.moveTo(174 - 14, 562); x.lineTo(174 + 14, 562); x.lineTo(174 + s * 74 + 10, 574); x.lineTo(174 + s * 74 - 10, 578); x.fill();
  const glow = x.createRadialGradient(78, 452, 2, 78, 452, 62); glow.addColorStop(0, 'rgba(255,190,80,.75)'); glow.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = glow; x.fillRect(16, 390, 124, 124);
  x.fillStyle = '#f3ead2'; x.fillRect(68, 474, 20, 84); x.strokeRect(68, 474, 20, 84); x.fillStyle = '#ef9b2d'; x.beginPath(); x.moveTo(78, 436); x.quadraticCurveTo(92, 462, 78, 472); x.quadraticCurveTo(64, 462, 78, 436); x.fill(); x.stroke();
  x.fillStyle = '#9a7a3c'; x.beginPath(); x.moveTo(154, 512); x.lineTo(194, 512); x.quadraticCurveTo(190, 540, 178, 543); x.lineTo(178, 556); x.lineTo(190, 562); x.lineTo(158, 562); x.lineTo(170, 556); x.lineTo(170, 543); x.quadraticCurveTo(158, 540, 154, 512); x.fill(); x.stroke();
  // the magician's open hand
  x.save(); x.translate(346, 520); x.strokeStyle = INK; const n = flaw === 3 ? 5 : 4; for (const [w, col] of [[21, INK], [16, '#efe8da']]) { x.strokeStyle = x.fillStyle = col; x.lineWidth = w; for (let i = 0; i < n; i++) { const a = -0.42 + 0.84 * i / (n - 1), l = [76, 90, 92, 82, 66][i]; x.beginPath(); x.moveTo(Math.sin(a) * 26 + (i - (n - 1) / 2) * 5, -4); x.lineTo(Math.sin(a) * l + (i - (n - 1) / 2) * 7, -Math.cos(a) * l); x.stroke(); } x.beginPath(); x.moveTo(-18, 26); x.lineTo(-52, -8); x.stroke(); x.beginPath(); x.ellipse(0, 20, w === 21 ? 36 : 33, w === 21 ? 36 : 33, 0, 0, 7); x.fill(); } x.fillStyle = '#23222c'; x.fillRect(-32, 50, 64, 40); x.restore();
  return c;
}
// One big brushed word, white on clear
export function paintedWord(text) {
  const [c, x] = canvas(1024, 400); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; let s = 300; do { s -= 8; x.font = `800 ${s}px ${SERIF}`; } while (x.measureText(text.toUpperCase()).width > 930); x.fillText(text.toUpperCase(), 512, 214);
  x.globalCompositeOperation = 'destination-out'; let r = 7; const q = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(0,0,0,${q() * 0.5})`; x.fillRect(q() * 1024, q() * 400, 20 + q() * 90, 1 + q() * 3); }
  x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 34; i++) { const a = 60 + q() * 900; x.fillRect(a, 250 + q() * 40, 3 + q() * 4, 20 + q() * 70); x.beginPath(); x.arc(q() * 1024, 30 + q() * 340, 1 + q() * 5, 0, 7); x.fill(); } return c;
}
export function plate(text) { const [c, x] = canvas(512, 200), g = x.createLinearGradient(0, 0, 512, 200); g.addColorStop(0, '#a5803f'); g.addColorStop(0.5, '#cda45a'); g.addColorStop(1, '#80602c'); x.fillStyle = g; x.fillRect(0, 0, 512, 200); x.strokeStyle = '#4a3414'; x.lineWidth = 5; x.strokeRect(12, 12, 488, 176); x.fillStyle = '#241705'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 700 42px ${SERIF}`; const w = text.split(' '), l = ['']; for (const q of w) { if (x.measureText(l.at(-1) + ' ' + q).width > 440) l.push(''); l[l.length - 1] = (l.at(-1) + ' ' + q).trim(); } l.forEach((q, i) => x.fillText(q, 256, 100 + (i - (l.length - 1) / 2) * 50)); return c; }
export function sheet(trait, value) { const [c, x] = canvas(640, 400); x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 640, 400); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(14, 14, 612, 372); x.textAlign = 'center'; x.fillStyle = INK; x.font = `600 58px ${SERIF}`; x.fillText('The real mask is', 320, 130); x.fillStyle = RED; x.font = `700 130px ${SERIF}`; x.fillText(word(trait, value), 320, 280); return c; }
// Points that make a picture out of shadows: 40 dots of [x, y, radius], 1 = full height
export function shadowDots(trait, value) {
  const [c, x] = canvas(64, 64); x.fillStyle = x.strokeStyle = '#000'; x.lineCap = 'round';
  if (trait === 0) { if (value) { x.beginPath(); x.arc(32, 32, 13, 0, 7); x.fill(); x.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(32 + Math.cos(a) * 19, 32 + Math.sin(a) * 19); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); } } else { x.beginPath(); x.arc(28, 32, 26, -1.2, 1.2); x.arc(18, 32, 26, 1.0, -1.0, true); x.fill(); } }
  else { x.lineWidth = 6; x.beginPath(); x.ellipse(32, 32, 24, 28, 0, 0, 7); x.stroke(); if (trait === 1) { for (const s of [-1, 1]) { x.beginPath(); x.arc(32 + s * 9, 25, 4, 0, 7); x.fill(); } x.lineWidth = 5; x.beginPath(); if (value) { x.moveTo(20, 40); x.quadraticCurveTo(32, 54, 44, 40); } else { x.moveTo(21, 49); x.quadraticCurveTo(32, 35, 43, 49); } x.stroke(); if (!value) for (const s of [-1, 1]) { x.beginPath(); x.arc(32 + s * 10, 35, 2.4, 0, 7); x.fill(); } } else { for (const s of [-1, 1]) { x.beginPath(); x.arc(32 + s * 10, 27, 4, 0, 7); x.fill(); } if (value) { x.lineWidth = 4.5; x.beginPath(); x.moveTo(38, 4); x.lineTo(30, 20); x.lineTo(36, 32); x.lineTo(27, 44); x.lineTo(33, 60); x.stroke(); } else { x.lineWidth = 5; x.beginPath(); x.moveTo(22, 45); x.lineTo(42, 45); x.stroke(); } } }
  const d = x.getImageData(0, 0, 64, 64).data, out = []; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (d[((j * 2 + 1) * 64 + i * 2 + 1) * 4 + 3] > 110) out.push([(i + 0.5) / 32 - 0.5, 0.5 - (j + 0.5) / 32]); return out;
}
