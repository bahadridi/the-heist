import * as T from 'three';

const TAU = Math.PI * 2;
function sequence(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}

// Bake periodic, multi-octave turbulence once. Each sky layer then needs
// one sample on the GPU rather than evaluating a noise loop per fragment.
function cloudMap() {
  const random = sequence(12509);
  const n = 256,
    size = n * n;
  const pixels = new Uint8Array(size * 4);
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let channel = 0; channel < 3; channel++) {
    const field = new Float32Array(size);
    let weight = 1,
      total = 0;
    for (let f = 4; f <= 128; f *= 2) {
      const grid = Float32Array.from({ length: f * f }, random);
      for (let y = 0; y < n; y++) {
        const v = (y * f) / n,
          j = v | 0,
          dy = smooth(v - j);
        const row = j * f,
          next = ((j + 1) % f) * f;
        for (let x = 0; x < n; x++) {
          const u = (x * f) / n,
            i = u | 0,
            k = (i + 1) % f,
            dx = smooth(u - i);
          const a = grid[row + i] * (1 - dx) + grid[row + k] * dx;
          const b = grid[next + i] * (1 - dx) + grid[next + k] * dx;
          field[y * n + x] += weight * (a + (b - a) * dy);
        }
      }
      total += weight;
      weight *= 0.6;
    }
    for (let i = 0; i < size; i++) {
      pixels[i * 4 + channel] = Math.round(255 * THREEClamp((field[i] / total - 0.5) * 1.48 + 0.5, 0, 1));
      pixels[4 * i + 3] = 255;
    }
  }
  const tex = new T.DataTexture(pixels, n, n);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
const THREEClamp = T.MathUtils.clamp;
const output = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const vault = `
varying vec3 ray;
uniform sampler2D fogMap;
uniform float clock;
vec3 night(vec3 d){
  // Indigo zenith, dusk at the rim, a warmer afterglow to the west.
  float h = max(0., d.y);
  float sun = max(0.,dot(d,normalize(vec3(.53,.05,-1.))));
  vec3 dusk = mix(vec3(.60,.15,.25),vec3(1.28,.40,.18),pow(sun,9.));
  vec3 sky = mix(dusk,vec3(.147,.048,.27),smoothstep(-.02,.21,h));
  sky = mix(sky,vec3(.013,.018,.100),smoothstep(.08,.42,h));
  sky = mix(sky,vec3(.002,.003,.024),smoothstep(.31,.90,h));

  // A tilted galactic dust lane, mapped onto a plane tangent to the zenith.
  vec2 top = d.xz/(.40+h);
  vec3 drift=texture2D(fogMap,top*.64+vec2(.32,.76)).rgb;
  vec3 clouds=texture2D(fogMap,top*1.7+drift.rg*.13).rgb;
  float lane = abs(dot(d,vec3(-.51,.81,.38)) + .2*(drift.r-.5));
  float arc = exp(-11.*lane);
  float mist = smoothstep(.27,.83,dot(vec3(.4,.38,.22),vec3(drift.b,clouds.r,clouds.g)));
  sky += (.28+1.8*arc)*mist*mix(vec3(.009,.05,.115),vec3(.114,.029,.17),drift.r)
      *smoothstep(.08,.43,h);
  sky += vec3(.13,.08,.12)*pow(mist,4.)*arc;

  // Backlit high streamers. Keep a clear, dark sky around the lunar limb.
  vec2 wind = vec2(1.91*d.x+.64*d.z+clock*.003, 5.6*d.y);
  float veil = texture2D(fogMap,wind+drift.bg*.12).r;
  sky = mix(sky,vec3(.16,.066,.24),.54*smoothstep(.53,.87,veil)*(1.-smoothstep(.07,.25,h)));
  sky += vec3(.24,.072,.05)*smoothstep(.58,.8,veil)*exp(-13.*h);

  vec3 moon=normalize(vec3(-.33,.35,-1.));
  float r=length(d-moon);
  float cut=length(d-normalize(moon+vec3(.048,.026,-.005)));
  float limb=1.-smoothstep(.082,.085,r);
  float crescent=limb*smoothstep(.073,.076,cut);
  sky+=vec3(.044,.09,.16)*exp(-6.*r)+vec3(.084,.121,.15)*exp(-40.*abs(r-.084));
  sky=mix(sky,vec3(.062,.094,.19),limb*.60);
  sky += vec3(.20,.23,.25)*exp(-24.*abs(r-.082))*(.28+smoothstep(.03,.09,cut));
  sky += mix(vec3(1.42,1.86,2.4),vec3(3.7,3.4,2.8),clouds.b)*crescent;
  return sky;
}
void main(){
  vec3 d=normalize(ray);
  vec3 sky=night(d);
  if(d.y<0.){
    // Two strata below the playable deck. Intersect planes analytically
    // so banks of mist have genuine parallax even when seen from above.
    vec2 slope = d.xz/max(.012,-d.y);
    vec2 flow=vec2(.0021,-.0014)*clock;
    vec2 uv=(cameraPosition.xz+slope*(cameraPosition.y+18.))*.009;
    vec3 a=texture2D(fogMap,uv+flow).rgb;
    vec2 high=(cameraPosition.xz+slope*(cameraPosition.y+6.))*.013;
    vec3 b=texture2D(fogMap,high-flow*.68+a.gb*.08).rgb;
    vec3 detail=texture2D(fogMap,high*2.72-flow*1.8+b.rg*.14).rgb;
    float density=dot(vec3(b.r, b.g, detail.b),vec3(.56,.25,.19));
    float bank=smoothstep(.31,.65,density);
    vec3 under=mix(vec3(.009,.009,.044),vec3(.125,.082,.28),smoothstep(.28,.81,a.r));
    vec3 lit=mix(vec3(.03,.041,.13),vec3(.29,.18,.41),smoothstep(.30,.83,density));
    lit+=vec3(.16,.076,.11)*detail.g*exp(-23.*abs(density-.58));
    vec3 sea=mix(under,lit,bank);
    sea+=vec3(.24,.048,.10)*exp(4.8*d.y);
    sky=mix(sky,sea,smoothstep(0.,.215,-d.y));
  }
  gl_FragColor=vec4(sky,1.);
  ${output}
}
`;

// Faceted hanging rock, roof turrets, spiral stairs and orrery rings.
// Flatten all architecture into one unlit, distance-graded vertex batch.
function archipelago(scene, clock) {
  const random = sequence(107),
    positions = [],
    colors = [],
    phases = [];
  for (const [degrees, radius, level, scale] of [
    [-40, 68, 1.2, 1.12],
    [34, 65, 4.3, 0.97],
    [52, 91, -4, 0.72],
    [-66, 87, 10, 0.64],
    [-101, 70, -1.5, 1.14],
    [87, 68, 4, 0.9],
    [123, 90, 8, 0.88],
    [159, 71, -4, 1.32],
    [-164, 90, 1, 0.75],
    [-130, 66, 8, 0.7],
  ]) {
    const angle = (degrees * TAU) / 360,
      phase = random() * TAU;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const ink = new T.Color().setRGB(0.018, 0.011, 0.062);
    const wall = new T.Color().setRGB(0.05, 0.03, 0.105);
    const roof = new T.Color().setRGB(0.017, 0.025, 0.087);
    const rim = new T.Color().setRGB(0.188, 0.079, 0.154);
    const gold = new T.Color().setRGB(0.92, 0.32, 0.064);
    const honey = new T.Color().setRGB(1.9, 0.78, 0.27);
    const stone = new T.Color().setRGB(0.049, 0.031, 0.1);
    const haze = new T.Color().setRGB(0.24, 0.069, 0.18);
    const tint = (color, value) =>
      color
        .clone()
        .multiplyScalar(value)
        .lerp(haze, Math.max(0, radius - 65) * 0.013);
    function vertex([x, y, z], color) {
      positions.push(
        s * (radius - z * scale) + c * x * scale,
        level + y * scale,
        -c * (radius - z * scale) + s * x * scale,
      );
      colors.push(color.r, color.g, color.b);
      phases.push(phase);
    }
    function polygon(color, a, b, c, d) {
      vertex(a, color);
      vertex(b, color);
      vertex(c, color);
      if (d) {
        vertex(c, color);
        vertex(d, color);
        vertex(a, color);
      }
    }
    function frustum(x, z, y, h, r, b, color, n = 8, rough = 0) {
      const ring = [];
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          dx = Math.sin(a),
          dz = Math.cos(a),
          k = 1 + (random() - 0.5) * rough;
        ring.push([
          [x + r * dx * k, y, z + r * dz * k],
          [x + b * dx * k, y + h, z + b * dz * k],
        ]);
      }
      for (let i = 0; i < n; i++) {
        const f = ring[i],
          g = ring[(i + 1) % n];
        const tone = 0.61 + 0.3 * Math.sin((i * TAU) / n) + 0.25 * random();
        polygon(tint(color, tone), f[0], f[1], g[1], g[0]);
        if (b > 0) polygon(tint(color, 1.18), f[1], g[1], [x, y + h, z]);
      }
    }
    function tower(x, z, base, height, r, main) {
      const e = base + height;
      frustum(x, z, base, height, r * 1.1, r, wall);
      frustum(x, z, e - 0.26, 0.5, r * 1.16, r * 1.23, ink);
      frustum(x, z, e + 0.2, 0.1, r * 1.25, r * 1.25, rim);
      frustum(x, z, e + 0.27, r * 0.92, r * 1.19, 0.71 * r, roof);
      frustum(x, z, e + r * 1.19, r * 0.43, r * 0.71, r * 0.76, ink);
      frustum(x, z, e + r * 1.62, r * 2.2, r * 0.79, 0, roof);
      const finial = e + r * 3.82;
      frustum(x, z, finial - 0.35, 1.2, 0.066, 0.02, ink, 5);
      if (main) {
        frustum(x, z, finial - 0.13, 0.19, 0.13, 0, honey, 5);
        polygon(
          rim,
          [x, finial + 0.83, z],
          [x - 1.9, finial + 0.64, z],
          [x - 1.45, finial + 0.34, z],
          [x, finial + 0.24, z],
        );
      }
      for (let row = 0; row < (main ? 4 : 2); row++) {
        const y = e - 0.59 - row * r * 1.34;
        for (let i = -2; i <= 2; i++) {
          if (random() < 0.34) continue;
          const a = i * 0.58;
          const u = x + 1.06 * r * Math.sin(a),
            v = z + r * 1.06 * Math.cos(a);
          const w = 0.115 * r;
          polygon(random() < 0.4 ? honey : gold, [u - w, y, z + (v - z)], [u, y + 0.19 * r, v], [u + w, y, v]);
          polygon(gold, [u - w, y, v], [u + w, y, v], [u + w, y - 0.45 * r, v], [u - w, y - 0.45 * r, v]);
        }
      }
    }
    frustum(0, 0, -0.46, 0.58, 5.32, 5.76, stone, 15, 0.25);
    frustum(0, 0, -0.38, -3, 5.45, 3.73, ink, 13, 0.34);
    frustum(0, 0, -3.34, -4, 3.83, 0.02, stone, 13, 0.58);
    for (let i = 0; i < 22; i++) {
      const a = (i * TAU) / 22,
        r = 2.5 + random() * 2.3;
      frustum(r * Math.cos(a), r * Math.sin(a), -0.32, -2 - random() * 4, 1.22, 0, stone, 5, 0.44);
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 1.25;
      tower(x, random() * 2 - 1, 0.05, 2.4 + random() * 4.1, 0.42 + random() * 0.4, false);
    }
    tower(-0.54, 0.65, 0.06, 9.5, 1.32, true);
    tower(2.17, -0.55, 0.06, 7.12, 0.74, true);
    // A helical staircase on the keep and a tilted orbit of antique brass.
    for (let i = 0; i < 64; i++) {
      const a = (TAU * i) / 32,
        y = 0.4 + i * 0.14;
      const point = (r, t, h) => [-0.54 + r * Math.sin(t), h, 0.65 + r * Math.cos(t)];
      polygon(
        i % 4 === 0 ? rim : ink,
        point(1.3, a, y),
        point(2.08, a, y),
        point(2.08, a + 0.21, y + 0.14),
        point(1.3, a + 0.21, y + 0.14),
      );
      polygon(
        rim,
        point(2.08, a, y + 0.42),
        point(2.08, a, y + 0.49),
        point(2.08, a + 0.21, y + 0.63),
        point(2.08, a + 0.21, y + 0.56),
      );
      const ring = (t, r) => [
        r * Math.sin(t),
        8 + r * 0.47 * Math.sin(t) + r * 0.7 * Math.cos(t),
        r * Math.cos(t),
      ];
      polygon(
        tint(rim, 2),
        ring(a / 2, 4.8),
        ring(a / 2, 4.88),
        ring(a / 2 + 0.102, 4.88),
        ring(a / 2 + 0.102, 4.8),
      );
    }
    for (const x of [-3.9, 0, 3.1]) {
      const y = x === 0 ? -10.1 : -6.6;
      frustum(x, 0, -1, y + 1, 0.04, 0.03, rim, 3);
      frustum(x, 0, y, 0.55, 0.25, 0, gold, 4);
      frustum(x, 0, y, -0.65, 0.25, 0, honey, 4);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('phase', new T.Float32BufferAttribute(phases, 1));
  const m = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      attribute float phase;
      uniform float clock;
      varying vec3 pigment;
      void main(){
        vec3 p=position;
        p.y+=.47*sin(phase+.35*clock);
        pigment=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        ${output}
      }`,
  });
  const land = new T.Mesh(geometry, m);
  scene.add(land);
}

function starfall(scene, clock) {
  const random = sequence(8087);
  const positions = [],
    glow = [];
  function light(x, y, z, size, power, ember) {
    positions.push(x, y, z);
    glow.push(size, power, random() * TAU, ember);
  }
  for (let i = 0; i < 5200; i++) {
    const t = random() * TAU,
      y = 0.035 + random() * 0.965,
      r = Math.sqrt(1 - y * y);
    const x = r * Math.sin(t),
      z = r * Math.cos(t);
    if (Math.hypot(x + 0.297, y - 0.315, z + 0.9) < 0.092) continue;
    const k = random() ** 6;
    light(
      x * 165,
      y * 165,
      z * 165,
      random() < 0.032 ? 10 + random() * 10 : 1.8 + 3 * k,
      (0.22 + 0.6 * k) * Math.min(1, 6 * y),
      0,
    );
  }
  for (let i = 0; i < 240; i++) {
    light(random() * 57 - 28.5, random() * 33 - 7, random() * 51 - 33, 3 + random() * 7, 0.86, 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('spark', new T.Float32BufferAttribute(glow, 4));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock },
    vertexShader: `
      attribute vec4 spark;
      varying vec4 glow;
      uniform float clock;
      void main(){
        vec3 p=position;
        float alpha=spark.y*(.73+.27*sin(clock*(.84+spark.z*.15)+spark.z*4.));
        float size=spark.x;
        if(spark.w>.5){
          p.y=mod(position.y+7.+clock*(.28+.05*spark.z),33.)-7.;
          p.x+=.53*sin(clock*.65+spark.z);
          p.z+=.48*cos(clock*.38+spark.z);
          float range=distance(p,cameraPosition);
          alpha*=smoothstep(1.4,4.,range)*(1.-smoothstep(13.,31.,range));
          size*=clamp(9./max(1.,range),.35,2.);
        }else{
          p+=cameraPosition;
        }
        glow=vec4(size,alpha,spark.z,spark.w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=size;
      }`,
    fragmentShader: `
      varying vec4 glow;
      void main(){
        vec2 d=abs(gl_PointCoord*2.-1.);
        float r=length(d);
        vec3 tint=mix(vec3(.57,.78,1.),vec3(1.,.81,.52),.5+.5*sin(glow.z));
        float a=1.-smoothstep(0.,1.,r);
        if(glow.w>.5){
          tint=vec3(1.,.45,.12);
          a=pow(a,2.)*2.;
        }else if(glow.x>7.){
          a=a*.27+max(0.,1.-r)*exp(-20.*min(d.x,d.y))+exp(-14.*r);
        }
        gl_FragColor=vec4(tint,clamp(a*glow.y,0.,1.));
        ${output}
      }`,
  });
  const stars = new T.Points(g, m);
  stars.frustumCulled = false;
  stars.renderOrder = -90;
  scene.add(stars);
}

export function firmament(scene) {
  const clock = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(176, 32, 18),
    new T.ShaderMaterial({
      uniforms: { clock, fogMap: { value: cloudMap() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: vault,
    }),
  );
  // Place the sky at the end of the opaque pass. Early depth rejection
  // keeps most sky pixels behind solid palace surfaces from being shaded.
  sky.material.depthFunc = T.LessEqualDepth;
  sky.frustumCulled = false;
  sky.renderOrder = 900;
  scene.add(sky);
  archipelago(scene, clock);
  starfall(scene, clock);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (t) => {
    clock.value = still ? 0 : t;
  };
}
