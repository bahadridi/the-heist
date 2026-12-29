// Final image: the scene is drawn in HDR, only lights brighter than white bloom, then ACES, colour grade and vignette.
import * as THREE from 'three';
import { VOL, volume, dark, glow, DARK } from './kit.js';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
const pass = (uniforms, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fragmentShader, ...o });
const target = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer });
export class Post {
  constructor(gl, samples) {
    this.gl = gl; this.scene = target(samples, true); this.a = target(); this.b = target(); this.c = target(); this.d = target(); this.bloom = this.haze = true; this.burst = 0; this.scene.depthTexture = new THREE.DepthTexture(4, 4); this.f = target(); this.g = target(); const tex = () => ({ value: null }), step = () => ({ value: new THREE.Vector2() });
    this.pick = pass({ t: tex(), s: step() }, 'uniform sampler2D t;uniform vec2 s;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*s).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.95,2.2,l);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}');
    this.blur = pass({ t: tex(), s: step() }, 'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+s*1.385).rgb+texture2D(t,u-s*1.385).rgb)*.316;c+=(texture2D(t,u+s*3.231).rgb+texture2D(t,u-s*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    // Volumetric haze: walk 9 steps from the camera and collect the lamp light hanging in the air
    this.fog = pass({ t: tex(), uVol: volume, uDark: dark, uGlow: glow, inv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, time: { value: 0 } }, `precision highp sampler3D;uniform sampler2D t;uniform sampler3D uVol;uniform vec3 uDark,eye;uniform mat4 inv;uniform float time,uGlow;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec4 q=inv*vec4(u*2.-1.,texture2D(t,u).r*2.-1.,1.);vec3 d=q.xyz/q.w-eye;float l=min(length(d),24.);d=normalize(d);float st=l/9.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 sum=vec3(0.);float a=1.;
      for(int i=0;i<9;i++){vec3 vWP=eye+d*st*(float(i)+j);vec4 v=texture(uVol,(vWP-vec3(${VOL.lo}))/vec3(${VOL.size}));v.rgb*=v.rgb*2.4;${DARK}float y=vWP.y-4.5*floor(clamp(vWP.y,0.,14.)/4.5+.02);float m=.007+.06*exp(-max(y,0.)*2.2)*n(vWP*vec3(.55,.9,.55)+vec3(time*.12,0.,time*.07));float e=exp(-m*st);sum+=a*(1.-e)*(v.rgb*uGlow*(1.-.96*dk)*(.35+.9*dot(v.rgb,vec3(.33)))+vec3(.006,.011,.026));a*=e;}
      gl_FragColor=vec4(sum,a);}`);
    this.soft = pass({ t: tex(), s: step() }, 'uniform sampler2D t;uniform vec2 s;void main(){gl_FragColor=texture2D(t,u)*.4+(texture2D(t,u+s*1.3)+texture2D(t,u-s*1.3))*.3;}');
    this.out = pass({ fog: tex(), burst: { value: 0 }, hz: { value: 1 }, t: tex(), b1: tex(), b2: tex(), k: { value: 1 }, time: { value: 0 }, day: { value: 0 }, aspect: { value: 1 } }, `uniform sampler2D t,b1,b2,fog;uniform float k,time,day,aspect,burst,hz;
      void main(){vec3 c=texture2D(t,u).rgb;if(burst>.02){vec2 v=(u-.5)*burst*.16;for(int i=1;i<8;i++)c+=texture2D(t,u-v*float(i)/7.).rgb;c/=8.;}if(hz>0.){vec4 f=texture2D(fog,u);c=c*f.a+f.rgb;}c+=(texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.6)*k;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.9);
      c+=mix(vec3(-.004,.001,.010),vec3(.008,.003,0.),day)*(1.-smoothstep(0.,.35,l));c*=mix(vec3(1.),vec3(1.03,1.,.95),smoothstep(.25,.9,l));
      vec2 q=(u-.5)*vec2(mix(1.,aspect,.35),1.);c*=1.-smoothstep(.28,.95,length(q))*.5;
      gl_FragColor=vec4(max(c,0.),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+time*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;}`, { toneMapped: true });
  }
  size(w, h) { this.scene.setSize(w, h); const f = (t, n) => t.setSize(Math.max(2, Math.round(w / n)), Math.max(2, Math.round(h / n))); f(this.a, 4); f(this.b, 4); f(this.c, 10); f(this.d, 10); f(this.f, 4); f(this.g, 4); this.out.uniforms.aspect.value = w / h; }
  run(m, to, from, x = 0, y = 0) { m.uniforms.t.value = from.texture; m.uniforms.s?.value.set(x, y); quad.material = m; this.gl.setRenderTarget(to); this.gl.render(quad, flat); }
  render(scene, cam, time, day) {
    const { gl, a, b, c, d, blur } = this; gl.setRenderTarget(this.scene); gl.render(scene, cam);
    if (this.bloom) { this.run(this.pick, a, this.scene, 1 / this.scene.width, 1 / this.scene.height); this.run(blur, b, a, 1 / a.width); this.run(blur, a, b, 0, 1 / a.height); this.run(blur, c, a, 1 / c.width); this.run(blur, d, c, 0, 1 / c.height); }
    if (this.haze) { const q = this.fog.uniforms; q.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); q.eye.value.setFromMatrixPosition(cam.matrixWorld); q.time.value = time; q.t.value = this.scene.depthTexture; quad.material = this.fog; gl.setRenderTarget(this.f); gl.render(quad, flat); this.run(this.soft, this.g, this.f, 1 / this.f.width); this.run(this.soft, this.f, this.g, 0, 1 / this.f.height); }
    const o = this.out.uniforms; o.fog.value = this.f.texture; o.hz.value = this.haze ? 1 : 0; o.burst.value = this.burst; o.b1.value = a.texture; o.b2.value = d.texture; o.k.value = this.bloom ? 1 : 0; o.time.value = time % 10; o.day.value = day; this.run(this.out, null, this.scene);
  }
}
// Lowers resolution when the device can't keep up, and raises it only once.
export class Quality {
  constructor(apply, steps) { this.steps = steps; this.i = 0; this.apply = apply; this.t = 0; this.n = 0; this.rest = 3; }
  frame(dt) { if (document.hidden || dt > 0.25) return; if ((this.rest -= dt) > 0) return; this.t += dt; if (++this.n < 80) return; const ms = this.t / this.n * 1000; this.t = this.n = 0; if (ms > 20.5 && this.i < this.steps.length - 1) { this.i++; this.rest = 1.5; this.apply(this.steps[this.i], this.i); } }
}
