// Procedural PBR surfaces: every material gets colour, normal and roughness maps from one height field.
import * as THREE from 'three';
export const phone = matchMedia('(pointer:coarse)').matches;
const N = phone ? 256 : 512;
let seed = 91; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function field(base, octaves) { // tileable value noise, 0..1
  const out = new Float32Array(N * N); let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++, base *= 2, amp *= 0.55) {
    const g = Float32Array.from({ length: base * base }, rand), s = base / N; sum += amp;
    for (let y = 0; y < N; y++) { const v = y * s, j = Math.floor(v), fy = v - j, ky = fy * fy * (3 - 2 * fy), a = (j % base) * base, b = ((j + 1) % base) * base;
      for (let x = 0; x < N; x++) { const u = x * s, i = Math.floor(u), fx = u - i, kx = fx * fx * (3 - 2 * fx), i2 = (i + 1) % base; out[y * N + x] += amp * ((g[a + i] * (1 - kx) + g[a + i2] * kx) * (1 - ky) + (g[b + i] * (1 - kx) + g[b + i2] * kx) * ky); } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
const cloud = field(4, 5), fine = field(32, 3), grit = Float32Array.from({ length: N * N }, rand);
const scratch = (() => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.strokeStyle = '#fff'; for (let i = 0; i < 150; i++) { x.globalAlpha = 0.1 + rand() * 0.5; x.lineWidth = 0.4 + rand() * 0.7; const a = rand() * 6.3, l = N * (0.03 + rand() * 0.2), px = rand() * N, py = rand() * N; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } const d = x.getImageData(0, 0, N, N).data; return Float32Array.from({ length: N * N }, (_, i) => d[i * 4 + 3] / 255); })();
const data = (a, srgb) => { const t = new THREE.DataTexture(a, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = phone ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
function pixels(draw, size = 256) { const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = size; b.width = b.height = N; draw(a.getContext('2d'), size); const x = b.getContext('2d'); x.translate(0, N); x.scale(1, -1); x.drawImage(a, 0, 0, N, N); return x.getImageData(0, 0, N, N).data; }

// draw: colour. relief: optional height drawing. weave/grain: built-in patterns. dirt, wear: how used it looks.
export function surface({ draw, relief, size = 256, rough = 0.7, vary = 0.25, metal = 0, bump = 2, noise = 0.12, emboss = 0, dirt = 0.35, wear = 0.3, grain = 0, weave = 0 } = {}) {
  const px = draw && pixels(draw, size), hp = relief && pixels(relief, size), n = N * N, col = new Uint8Array(n * 4), nor = new Uint8Array(n * 4), rou = new Uint8Array(n * 4), h = new Float32Array(n);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, l = px ? (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255 : 1, streak = grain ? fine[(((y * 3) % N) * N) + (x >> 3)] : 0, thread = weave ? (Math.sin(x / N * Math.PI * 2 * weave) * Math.sin(y / N * Math.PI * 2 * weave) * 0.5 + 0.5) : 0;
    h[i] = (hp ? hp[i * 4] / 255 : l * emboss) + (cloud[i] - 0.5) * noise + (fine[i] - 0.5) * noise * 0.7 - scratch[i] * wear * 0.12 + streak * grain * 0.25 + thread * (weave ? 0.16 : 0);
    const age = 1 - dirt * (0.75 * Math.max(0, 0.62 - cloud[i]) * 2 + 0.35 * (1 - fine[i])) - (grit[i] - 0.5) * 0.05 - streak * grain * 0.35 - (weave ? (1 - thread) * 0.16 : 0);
    for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.max(0, Math.min(255, (px ? px[i * 4 + c] : 255) * age + scratch[i] * wear * 22)); col[i * 4 + 3] = 255;
    rou[i * 4 + 1] = Math.max(8, Math.min(255, 255 * (rough + (0.55 - cloud[i]) * vary * 1.6 + (fine[i] - 0.5) * vary * 0.5 + scratch[i] * wear * 0.25))); rou[i * 4 + 2] = 255 * metal; rou[i * 4 + 3] = 255;
  }
  const k = bump * N / 256; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k, q = 1 / Math.hypot(dx, dy, 1); nor[i * 4] = (-dx * q * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (-dy * q * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (q * 0.5 + 0.5) * 255; nor[i * 4 + 3] = Math.max(0, Math.min(255, h[i] * 255)); }
  let sum = 0; for (let i = 0; i < n; i++) sum += rou[i * 4 + 1]; const r = data(rou); r.userData = { mean: sum / n / 255 }; return { map: data(col, true), normalMap: data(nor), roughnessMap: r, metalnessMap: metal ? r : null, roughness: 1, metalness: metal ? 1 : 0 };
}
