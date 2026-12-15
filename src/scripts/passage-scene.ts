/**
 * The passage: the 3D part of the hub-to-page transition (owner brief, 2026-12-15, revised with the owner's
 * reference images: a violet portal tunnel of rings and streaks, a vivid blue Earth with a cyan glow).
 * Built with Three.js; loaded on demand by voyage.ts. Every frame is a pure function of the time t (seconds),
 * so the same scene plays forwards (a card click) and backwards (Back, or "All destinations").
 *
 *   (0.0  a swirl of stars and particles over the page: drawn by voyage.ts on a 2D canvas)
 *   0.8  the portal opens: rings of violet and blue light, gold sparks, streaks rushing past
 *   3.9  out of the portal into deep space; the Earth glows ahead, the Americas facing us
 *   6.6  it turns to the Amazon as we fall towards it, into the clouds
 *   (7.0  the owner's aerial film of the river, then "Welcome to the Amazon": voyage.ts)
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  FrontSide,
  Group,
  LineSegments,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  Points,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/* ---------- Timeline (seconds) ---------- */
export const P = {
  open: 0.8, // the portal opens behind the swirl
  out: 3.9, // out of the portal into space
  earthIn: 3.7, // the Earth glows ahead
  cloud: 6.2, // into the clouds
  film: 7.0, // the aerial film takes over (voyage.ts)
  welcome: 8.0, // Welcome to the Amazon (voyage.ts)
};

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ---------- How fast we travel through the portal, and how far we have come ---------- */
const speed = (t: number) => smooth(P.open - 0.3, P.open + 1.2, t) * (1 - 0.92 * smooth(P.out - 0.7, P.out + 0.4, t));
const STEP = 0.01;
const TRAVEL = (() => {
  const a = new Float32Array(1400);
  for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + speed(i * STEP) * STEP;
  return a;
})();
const travel = (t: number) => {
  const i = clamp(t / STEP, 0, TRAVEL.length - 2);
  const i0 = Math.floor(i);
  return mix(TRAVEL[i0], TRAVEL[i0 + 1], i - i0);
};

/* ---------- Shaders ---------- */
const NOISE = /* glsl */ `
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * n3(p); p = p * 2.07 + 1.3; a *= .5; } return v; }
`;

const POINT_VERT = /* glsl */ `
attribute vec3 color;
attribute float aSize;
attribute float aSeed;
uniform float uPx, uTime, uTravel, uMode, uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec3 p = position;
  float a = 1.;
  if (uMode > .5) {
    // sparks streaming through the portal towards us, turning with it
    p.z = mod(p.z + uTravel, 150.) - 146.;
    float ang = uTime * .5 + p.z * .01;
    p.xy = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xy;
    a = smoothstep(-146., -100., p.z) * smoothstep(3., -1.5, p.z);
  } else {
    a = .6 + .4 * sin(uTime * (1.5 + aSeed * 3.) + aSeed * 40.);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = clamp(aSize * uPx / max(-mv.z, .1), 0., 48.);
  gl_Position = projectionMatrix * mv;
  vColor = color;
  vAlpha = a * uOpacity;
}`;
const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec2 q = gl_PointCoord - .5;
  float d = dot(q, q);
  float a = exp(-d * 22.) + exp(-d * 110.) * .9;
  if (a < .01) discard;
  gl_FragColor = vec4(vColor * a * vAlpha, 1.);
}`;

const LINE_VERT = /* glsl */ `
attribute vec3 color;
attribute float aEnd;
uniform float uTravel, uLen, uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec3 p = position;
  p.z = mod(p.z + uTravel, 150.) - 146. - aEnd * uLen;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  vColor = color;
  vAlpha = uOpacity * (1. - aEnd) * smoothstep(-146., -90., p.z) * smoothstep(2., -2., p.z);
}`;
const LINE_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){ gl_FragColor = vec4(vColor * vAlpha, 1.); }`;

// the portal: rings of violet and blue light with gold edges, wisps, a white-hot heart far ahead
const TUNNEL_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const TUNNEL_FRAG = /* glsl */ `
uniform float uTravel, uTime, uOpacity;
varying vec2 vUv;
${NOISE}
void main(){
  float depth = (1. - vUv.y) * 200.;
  float a = vUv.x * 6.2831853;
  float swirl = depth * .02 + uTime * .35;
  vec3 q = vec3(cos(a + swirl) * 1.5, sin(a + swirl) * 1.5, depth * .05 - uTravel * .05);
  float n = fbm(q);
  float n2 = fbm(q * 2.3 + 4.);
  // the rings, rushing towards us
  float rp = fract(depth * .085 - uTravel * .085 + n * .35);
  float ring = smoothstep(0., .03, rp) * smoothstep(.14, .03, rp);
  float rim = smoothstep(.0, .02, rp) * smoothstep(.07, .02, rp);
  vec3 violet = vec3(.55, .2, 1.), blue = vec3(.22, .42, 1.), magenta = vec3(.95, .3, .95), gold = vec3(1., .66, .28);
  vec3 base = mix(violet, blue, smoothstep(.3, .55, n2));
  base = mix(base, magenta, smoothstep(.62, .8, fbm(q * .7 + 9.)) * .6);
  vec3 col = base * pow(n, 3.2) * .9;                  // the glowing walls, dark between
  col += base * ring * pow(n, 1.5) * .75;               // rings
  col += mix(vec3(.8, .75, 1.), gold, step(.58, n2)) * rim * pow(n2, 1.4) * 1.3; // bright edges, gold here and there
  col += gold * pow(1. - abs(n2 - .5) * 2., 30.) * .8;  // fine golden filaments
  float fade = smoothstep(0., 28., depth) * exp(-depth * .011);
  gl_FragColor = vec4(col * fade * uOpacity, 1.);
}`;

// the sky: violet space inside the portal, then deep navy with a cyan nebula around the Earth
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const SKY_FRAG = /* glsl */ `
uniform float uBlue, uTime;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  float neb = fbm(d * 2.4 + vec3(0., 0., uTime * .02));
  float neb2 = fbm(d * 5. + 3.);
  vec3 violet = vec3(.012, .006, .03) + vec3(.12, .04, .22) * pow(neb, 3.) * 2.;
  // image 3: deep navy to the left, glowing cyan nebula on the right
  float side = smoothstep(-.6, .9, d.x + (neb - .5) * .8);
  vec3 blue = mix(vec3(.004, .015, .045), vec3(.02, .16, .32), side) + vec3(.1, .55, .8) * pow(neb2, 3.5) * side * 1.6;
  gl_FragColor = vec4(mix(violet, blue, uBlue), 1.);
}`;

// the Earth: the NASA Blue Marble, made vivid like the owner's image, with clouds that belong to it
const EARTH_VERT = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalV;
void main(){
  vObj = normalize(position);
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const EARTH_FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform float uHaveTex, uTime, uCloud, uOpacity;
varying vec3 vObj;
varying vec3 vNormalV;
${NOISE}
const float PI = 3.14159265;
void main(){
  vec3 n = normalize(vObj);
  float lat = asin(clamp(n.y, -1., 1.));
  float lon = atan(n.x, n.z);
  vec2 uv = vec2(fract((lon + PI) / (2. * PI)), .5 - lat / PI);
  vec3 tex = uHaveTex > .5 ? texture2D(uTex, uv).rgb : vec3(.05, .2, .6);
  float ocean = smoothstep(.36, .5, tex.b / (tex.r + tex.g + tex.b + 1e-3));
  vec3 sea = mix(vec3(.004, .05, .32), vec3(.03, .26, .8), smoothstep(.0, .12, tex.b));
  vec3 land = tex * vec3(1., 1.3, .8) * 1.6;
  vec3 col = mix(land, sea, ocean);
  vec3 L = normalize(vec3(-.35, .3, .9));
  vec3 nv = normalize(vNormalV);
  float diff = smoothstep(-.3, .7, dot(nv, L));
  col *= .25 + 1.05 * diff;
  col += vec3(.7, .85, 1.) * pow(max(dot(nv, normalize(L + vec3(0., 0., 1.))), 0.), 50.) * ocean * .35;
  // clouds
  vec3 w = n * 3.;
  float cn = fbm(w + vec3(uTime * .01, 0., 0.));
  float cn2 = fbm(w * 3.1 + 2.);
  float cloud = smoothstep(.6 - uCloud * .38, .86 - uCloud * .3, cn * .72 + cn2 * .4);
  col = mix(col, vec3(1.) * (.45 + .8 * diff), cloud * (.8 + uCloud * .2));
  // the thin cyan air at the edge
  float fres = pow(1. - max(nv.z, 0.), 3.2);
  col += vec3(.25, .75, 1.) * fres * .9;
  gl_FragColor = vec4(col * uOpacity, 1.);
}`;
const HALO_FRAG = /* glsl */ `
uniform float uOpacity;
varying vec3 vNormalV;
void main(){
  float i = pow(clamp(.62 - dot(normalize(vNormalV), vec3(0., 0., 1.)), 0., 1.), 3.);
  gl_FragColor = vec4(vec3(.25, .78, 1.) * i * 2.6 * uOpacity, 1.);
}`;

/* ---------- Textures drawn on a canvas ---------- */
function glowTexture(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function cloudTexture(seed: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const r = rng(seed);
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, d = Math.pow(r(), 0.7) * 70;
    const px = 128 + Math.cos(a) * d, py = 132 + Math.sin(a) * d * 0.62;
    const rad = 26 + r() * 46;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const b = 0.1 + r() * 0.1;
    g.addColorStop(0, `rgba(255,255,255,${b})`);
    g.addColorStop(0.55, `rgba(255,255,255,${b * 0.5})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function pointsMaterial(mode: number, px: number) {
  return new ShaderMaterial({
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    uniforms: { uPx: { value: px }, uTime: { value: 0 }, uTravel: { value: 0 }, uMode: { value: mode }, uOpacity: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

const lin = (hex: string) => new Color(hex);

/* ---------- The scene ---------- */
export type PassageScene = {
  render: (t: number) => void;
  resize: () => void;
  dispose: () => void;
};

export const EARTH_TEX = { lg: '/media/voyage/earth-4k.webp', sm: '/media/voyage/earth-2k.webp' };

export function createPassage(canvas: HTMLCanvasElement, small: boolean): PassageScene {
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance', alpha: false });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x020308, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.01, 1400);
  scene.add(camera);
  const px = () => (window.innerHeight * dpr * 0.5) / Math.tan((camera.fov * Math.PI) / 360);

  /* the sky */
  const skyMat = new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: { uBlue: { value: 0 }, uTime: { value: 0 } },
    side: BackSide,
    depthWrite: false,
  });
  const sky = new Mesh(new SphereGeometry(1000, 48, 24), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  /* stars around the Earth: white and ice blue, a few gold */
  const r2 = rng(23);
  const S = small ? 2500 : 6000;
  const sp = new Float32Array(S * 3), sc = new Float32Array(S * 3), ss = new Float32Array(S), sseed = new Float32Array(S);
  const starCols = [lin('#ffffff'), lin('#cfe8ff'), lin('#9fdcff'), lin('#e8f4ff'), lin('#ffe7b8')];
  for (let i = 0; i < S; i++) {
    const u = r2() * 2 - 1, th = r2() * TAU, rad = 80 + r2() * 120;
    sp[i * 3] = Math.sqrt(1 - u * u) * Math.cos(th) * rad;
    sp[i * 3 + 1] = u * rad;
    sp[i * 3 + 2] = Math.sqrt(1 - u * u) * Math.sin(th) * rad;
    const c = starCols[Math.floor(r2() * starCols.length)];
    const br = 0.35 + r2() * 0.6;
    sc[i * 3] = c.r * br; sc[i * 3 + 1] = c.g * br; sc[i * 3 + 2] = c.b * br;
    ss[i] = (r2() > 0.97 ? 2.6 : 0.6 + r2() * 0.9) * (small ? 1.3 : 1);
    sseed[i] = r2();
  }
  const sgeo = new BufferGeometry();
  sgeo.setAttribute('position', new BufferAttribute(sp, 3));
  sgeo.setAttribute('color', new BufferAttribute(sc, 3));
  sgeo.setAttribute('aSize', new BufferAttribute(ss, 1));
  sgeo.setAttribute('aSeed', new BufferAttribute(sseed, 1));
  const smat = pointsMaterial(0, px());
  const stars = new Points(sgeo, smat);
  stars.frustumCulled = false;
  scene.add(stars);

  /* the portal */
  const portal = new Group();
  scene.add(portal);
  const tgeo = new CylinderGeometry(5, 5, 200, small ? 64 : 128, small ? 160 : 300, true);
  tgeo.rotateX(Math.PI / 2);
  tgeo.translate(0, 0, -98);
  const tmat = new ShaderMaterial({
    vertexShader: TUNNEL_VERT,
    fragmentShader: TUNNEL_FRAG,
    uniforms: { uTravel: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  portal.add(new Mesh(tgeo, tmat));
  const heart = new Sprite(
    new SpriteMaterial({
      map: glowTexture([[0, 'rgba(255,252,240,1)'], [0.15, 'rgba(255,226,170,0.9)'], [0.4, 'rgba(190,120,255,0.35)'], [1, 'rgba(0,0,0,0)']]),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  heart.position.set(0, 0, -110);
  heart.scale.setScalar(22);
  portal.add(heart);

  // sparks: gold, orange, violet and white motes streaming through
  const r3 = rng(37);
  const D = small ? 3500 : 9000;
  const dp = new Float32Array(D * 3), dc = new Float32Array(D * 3), ds = new Float32Array(D), dseed = new Float32Array(D);
  const sparkCols = [lin('#ffc35c'), lin('#ffdf9e'), lin('#ff9a3c'), lin('#b07cff'), lin('#7fb2ff'), lin('#ffffff')];
  for (let i = 0; i < D; i++) {
    const a = r3() * TAU, rad = 0.8 + Math.pow(r3(), 0.55) * 4.3;
    dp[i * 3] = Math.cos(a) * rad;
    dp[i * 3 + 1] = Math.sin(a) * rad;
    dp[i * 3 + 2] = -r3() * 150;
    const c = sparkCols[r3() < 0.55 ? Math.floor(r3() * 3) : Math.floor(r3() * sparkCols.length)];
    const br = 0.5 + r3() * 0.8;
    dc[i * 3] = c.r * br; dc[i * 3 + 1] = c.g * br; dc[i * 3 + 2] = c.b * br;
    ds[i] = (0.04 + r3() * 0.07) * (small ? 1.3 : 1);
    dseed[i] = r3();
  }
  const dgeo = new BufferGeometry();
  dgeo.setAttribute('position', new BufferAttribute(dp, 3));
  dgeo.setAttribute('color', new BufferAttribute(dc, 3));
  dgeo.setAttribute('aSize', new BufferAttribute(ds, 1));
  dgeo.setAttribute('aSeed', new BufferAttribute(dseed, 1));
  const dmat = pointsMaterial(1, px());
  const sparks = new Points(dgeo, dmat);
  sparks.frustumCulled = false;
  portal.add(sparks);

  // streaks of white and blue light
  const L = small ? 600 : 1500;
  const lp = new Float32Array(L * 6), lc = new Float32Array(L * 6), le = new Float32Array(L * 2);
  const streakCols = [lin('#ffffff'), lin('#cfe0ff'), lin('#9ab8ff'), lin('#c9a2ff'), lin('#ffd9a0')];
  for (let i = 0; i < L; i++) {
    const a = r3() * TAU, rad = 1.5 + Math.pow(r3(), 0.4) * 3.4, z = -r3() * 150;
    const c = streakCols[Math.floor(r3() * streakCols.length)];
    for (let e = 0; e < 2; e++) {
      const j = i * 2 + e;
      lp[j * 3] = Math.cos(a) * rad; lp[j * 3 + 1] = Math.sin(a) * rad; lp[j * 3 + 2] = z;
      lc[j * 3] = c.r; lc[j * 3 + 1] = c.g; lc[j * 3 + 2] = c.b;
      le[j] = e;
    }
  }
  const lgeo = new BufferGeometry();
  lgeo.setAttribute('position', new BufferAttribute(lp, 3));
  lgeo.setAttribute('color', new BufferAttribute(lc, 3));
  lgeo.setAttribute('aEnd', new BufferAttribute(le, 1));
  const lmat = new ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    uniforms: { uTravel: { value: 0 }, uLen: { value: 0 }, uOpacity: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const streaks = new LineSegments(lgeo, lmat);
  streaks.frustumCulled = false;
  portal.add(streaks);

  /* the Earth */
  const earth = new Group();
  scene.add(earth);
  const emat = new ShaderMaterial({
    vertexShader: EARTH_VERT,
    fragmentShader: EARTH_FRAG,
    uniforms: { uTex: { value: null as Texture | null }, uHaveTex: { value: 0 }, uTime: { value: 0 }, uCloud: { value: 0 }, uOpacity: { value: 0 } },
    side: FrontSide,
  });
  const globe = new Mesh(new SphereGeometry(1, small ? 96 : 160, small ? 64 : 120), emat);
  earth.add(globe);
  const hmat = new ShaderMaterial({
    vertexShader: EARTH_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: { uOpacity: { value: 0 } },
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const halo = new Mesh(new SphereGeometry(1.09, 96, 64), hmat);
  earth.add(halo);
  new TextureLoader().load(small ? EARTH_TEX.sm : EARTH_TEX.lg, (tex) => {
    tex.colorSpace = SRGBColorSpace;
    tex.flipY = false;
    tex.wrapS = RepeatWrapping;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    emat.uniforms.uTex.value = tex;
    emat.uniforms.uHaveTex.value = 1;
  });

  /* the clouds we fall into */
  const r5 = rng(51);
  const cloudTex = [cloudTexture(3), cloudTexture(8), cloudTexture(17)];
  const clouds: { s: Sprite; m: SpriteMaterial; z: number }[] = [];
  const cloudGroup = new Group();
  camera.add(cloudGroup);
  const C = small ? 26 : 50;
  for (let i = 0; i < C; i++) {
    const m = new SpriteMaterial({ map: cloudTex[i % 3], transparent: true, depthWrite: false, opacity: 0, rotation: r5() * TAU });
    const s = new Sprite(m);
    const z = -2 - r5() * 40;
    s.position.set((r5() - 0.5) * 30, (r5() - 0.5) * 18, z);
    const sz = 8 + r5() * 14;
    s.scale.set(sz, sz * 0.8, 1);
    cloudGroup.add(s);
    clouds.push({ s, m, z });
  }

  /* post: bloom on larger screens; tone mapping everywhere */
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = small ? null : new UnrealBloomPass(new Vector2(window.innerWidth, window.innerHeight), 0.7, 0.5, 0.78);
  if (bloom) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function render(t: number) {
    const tr = travel(t) * 70;

    /* the portal */
    const pIn = smooth(P.open - 0.5, P.open + 0.5, t);
    const pOut = 1 - smooth(P.out - 0.5, P.out + 0.35, t);
    const pv = pIn * pOut;
    portal.visible = pv > 0.001;
    tmat.uniforms.uTravel.value = tr;
    tmat.uniforms.uTime.value = t;
    tmat.uniforms.uOpacity.value = pv;
    dmat.uniforms.uTravel.value = tr;
    dmat.uniforms.uTime.value = t;
    dmat.uniforms.uOpacity.value = pv * 0.9;
    lmat.uniforms.uTravel.value = tr;
    lmat.uniforms.uLen.value = speed(t) * 10;
    lmat.uniforms.uOpacity.value = pv * 0.55;
    // the heart of the portal grows as we reach the end of it
    const reach = smooth(P.out - 1.4, P.out, t);
    heart.position.z = mix(-110, -12, Math.pow(reach, 2));
    heart.scale.setScalar(mix(22, 16, reach));
    heart.material.opacity = pv * mix(0.6, 0.9, reach);

    /* the camera rolls gently through the portal, then steadies */
    camera.rotation.z = Math.sin(t * 0.9) * 0.18 * pv;
    camera.fov = 62 + 14 * smooth(P.open, P.open + 1.2, t) * pOut;
    camera.updateProjectionMatrix();

    /* space and the Earth: the Americas face us, then it turns to the Amazon as we fall */
    const e = smooth(P.out - 0.05, P.out + 0.7, t);
    skyMat.uniforms.uBlue.value = smooth(P.out - 0.6, P.out + 0.4, t);
    skyMat.uniforms.uTime.value = t;
    smat.uniforms.uTime.value = t;
    smat.uniforms.uOpacity.value = mix(0.35, 1, e) * (1 - smooth(P.cloud, P.cloud + 0.6, t));
    earth.visible = e > 0.001;
    const k = clamp((t - P.earthIn) / (P.cloud + 0.7 - P.earthIn));
    const dist = mix(3.3, 1.02, Math.pow(easeIO(k), 0.85));
    const turn = easeIO(smooth(P.earthIn + 0.5, P.cloud + 0.2, t));
    earth.position.set(mix(0.9, 0, easeIO(k)), mix(-0.1, 0, k), -dist);
    earth.rotation.order = 'XYZ';
    earth.rotation.x = mix(14, -3.75, turn) * D2R; // Iquitos: 3.75° S, 73.25° W
    earth.rotation.y = -mix(-48, -73.25, turn) * D2R;
    emat.uniforms.uTime.value = t;
    emat.uniforms.uCloud.value = smooth(P.cloud - 1.2, P.cloud + 0.4, t);
    emat.uniforms.uOpacity.value = e;
    hmat.uniforms.uOpacity.value = e * (1 - smooth(P.cloud - 0.6, P.cloud + 0.2, t) * 0.7);

    /* into the clouds */
    const cl = smooth(P.cloud - 0.3, P.cloud + 0.3, t);
    cloudGroup.visible = cl > 0.001;
    if (cloudGroup.visible) {
      const fall = Math.max(0, t - (P.cloud - 0.3)) * 26;
      for (const c of clouds) {
        const z = ((c.z + fall + 44) % 44) - 44 + 2;
        c.s.position.z = z;
        c.m.opacity = cl * smooth(-44, -30, z) * smooth(0.5, -4, z) * 0.85;
        c.m.color.setRGB(0.86, 0.9, 1);
      }
    }

    if (bloom) bloom.strength = mix(0.75, 0.45, e);
    composer.render();
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const p = px();
    for (const m of [smat, dmat]) m.uniforms.uPx.value = p;
  }

  function dispose() {
    scene.traverse((ob) => {
      const m = ob as Mesh;
      m.geometry?.dispose();
      const mat = m.material as any;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x: any) => { x.map?.dispose(); x.uniforms?.uTex?.value?.dispose?.(); x.dispose(); });
    });
    composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { render, resize, dispose };
}
