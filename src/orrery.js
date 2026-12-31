import * as T from 'three';

export function orrery(scene) {
  const root = new T.Group();
  root.position.set(0, 8, -9);
  scene.add(root);

  const metal = (color, emissive) =>
    new T.MeshStandardMaterial({
      color,
      emissive,
      metalness: 0.65,
      roughness: 0.3,
    });
  const gold = metal(0xe0a040, 0x3a1a04);
  const brass = metal(0xa8682c, 0x241003);
  const O = new T.Object3D();
  const add = (geo, mat, parent) => {
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const many = (geo, mat, n, parent, place) => {
    const m = new T.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      O.position.set(0, 0, 0);
      O.rotation.set(0, 0, 0);
      O.scale.setScalar(1);
      place(i, (i / n) * Math.PI * 2);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
    }
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };

  const glow = new T.PointLight(0xffc070, 25, 12);
  glow.position.z = 1.8;
  root.add(glow);

  // Clock face, tilted toward the viewer
  const dial = new T.Group();
  dial.rotation.x = 0.306;
  root.add(dial);
  add(new T.TorusGeometry(1.72, 0.045, 8, 80), gold, dial);
  add(new T.TorusGeometry(1.32, 0.02, 6, 64), brass, dial);
  many(new T.BoxGeometry(0.03, 0.16, 0.05), gold, 60, dial, (i, a) => {
    const major = i % 5 === 0;
    O.position.set(Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0);
    O.rotation.z = -a;
    O.scale.set(major ? 2.2 : 1, major ? 1.7 : 0.8, 1);
  });
  const hand = (len, w) => {
    const g = new T.ConeGeometry(w, len, 4);
    g.scale(1, 1, 0.4);
    g.translate(0, 0.84 + len / 2, 0.08);
    return add(g, gold, dial);
  };
  const hour = hand(0.4, 0.1),
    minute = hand(0.72, 0.06);

  // Eclipse
  add(new T.SphereGeometry(0.82, 40, 24), new T.MeshBasicMaterial({ color: 0x020207 }), dial);
  const time = { value: 0 };
  add(
    new T.PlaneGeometry(4.4, 4.4),
    new T.ShaderMaterial({
      uniforms: { t: time },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;
void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float t;
void main(){
float d=length(p),a=atan(p.y,p.x),e=max(d-.82,0.);
float r=.6+.25*sin(a*9.+t*.4)+.15*sin(a*17.-t*.6);
vec3 c=vec3(1.,.42,.1)*exp(-e*3.2)*r+vec3(1.,.8,.5)*exp(-e*22.);
c+=vec3(1.,.85,.6)*exp(-14.*length(p-vec2(.59,.59)));
gl_FragColor=vec4(c*(1.-smoothstep(1.2,2.2,d)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
    dial,
  );

  // Armillary rings with jewelled studs
  const stud = new T.OctahedronGeometry(0.075);
  const rings = [3.08, 2.74, 2.4, 2.06].map((r, i) => {
    const g = new T.TorusGeometry(r, 0.04, 8, 100);
    g.scale(1, 1, 2.4);
    const m = add(g, i % 2 ? brass : gold, root);
    many(stud, i % 2 ? gold : brass, 24, m, (j, a) => {
      O.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      O.scale.set(1, 1, j % 6 ? 1.3 : 2.2);
    });
    return m;
  });

  // Orbiting stars
  const N = 42;
  const stars = many(
    new T.OctahedronGeometry(0.055),
    new T.MeshBasicMaterial({ color: 0xffdf9a }),
    N,
    root,
    () => {},
  );

  return (t) => {
    time.value = t;
    minute.rotation.z = -t * 0.25;
    hour.rotation.z = (-t * 0.25) / 12 - 1;
    rings.forEach((m, i) => {
      const s = i % 2 ? -1 : 1;
      m.rotation.set(
        1.05 + i * 0.5 + Math.sin(t * 0.2 + i) * 0.2,
        s * (0.5 + t * (0.1 + i * 0.035)),
        t * 0.08 * s,
      );
    });
    root.position.y = 8 + Math.sin(t * 0.6) * 0.08;
    for (let i = 0; i < N; i++) {
      const r = 1.9 + ((i * 0.618) % 1) * 1.2;
      const a = i * 2.4 + t * (0.5 / r + 0.06),
        k = (i % 3) * 1.05 + 0.35;
      const y = Math.sin(a) * r;
      O.position.set(Math.cos(a) * r, y * Math.sin(k), y * Math.cos(k));
      O.rotation.set(0, t + i, 0);
      O.scale.setScalar(0.75 + 0.4 * Math.sin(t * 2 + i * 1.7));
      O.updateMatrix();
      stars.setMatrixAt(i, O.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
  };
}
