/**
 * The passage: the 3D scene behind the hub-to-page transition (owner brief, 2026-12-15).
 * Built with Three.js; loaded on demand by voyage.ts. Every frame is a pure function of the time t
 * (seconds), so the same scene plays forwards (a card click) and backwards (the browser's Back button).
 *
 *   0.0  the galaxy around the visitor starts to swirl; stars appear
 *   1.0  the stars break into particle dust and the travel begins
 *   1.9  we dive into the galaxy's core
 *   2.7  through a living tunnel of gold, violet, teal and rose light
 *   4.2  the light slows into a field of stars
 *   4.6  we turn and fall through the clouds
 *   6.2  out over the rainforest canopy in golden light (Welcome to the Amazon plays over it)
 */
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/* ---------- Timeline (seconds) ---------- */
export const P = {
  dust: 1.0, // the stars start to break into dust
  dive: 1.9, // we fall towards the core
  core: 2.95, // through the heart of the galaxy
  slow: 4.2, // the light slows into stars
  fall: 4.6, // we turn towards the Earth and fall
  canopy: 6.2, // out of the clouds over the forest
  welcome: 6.0, // the welcome title rises
  end: 9.2,
};

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIn = (t: number) => t * t * t;
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** a seeded random, so the scene is the same every time */
function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const gauss = (r: () => number) => (r() + r() + r() + r() - 2) / 2;

/* ---------- How fast we travel, and how far we have come (for the dust and the tunnel) ---------- */
const speed = (t: number) =>
  smooth(P.dust - 0.2, P.dive + 0.6, t) * mix(0.35, 1, smooth(P.dive, P.core, t)) * (1 - 0.96 * smooth(P.slow - 0.6, P.fall + 0.3, t));
const STEP = 0.01;
const TRAVEL = (() => {
  const a = new Float32Array(1600);
  for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + speed(i * STEP) * STEP;
  return a;
})();
const travel = (t: number) => {
  const i = clamp(t / STEP, 0, TRAVEL.length - 2);
  const i0 = Math.floor(i);
  return mix(TRAVEL[i0], TRAVEL[i0 + 1], i - i0);
};
/** the galaxy's swirl, an angle that keeps gathering pace */
const spin = (t: number) => 0.12 * t + 0.55 * Math.pow(Math.min(t, 3.2), 2.2);

/* ---------- Shaders ---------- */
const POINT_VERT = /* glsl */ `
attribute vec3 color;
attribute float aSize;
attribute vec4 aSeed;
uniform float uPx, uTime, uSpin, uDust, uTravel, uMode, uOpacity, uFade;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec3 p = position;
  float a = 1.;
  if (uMode < .5) {
    // the galaxy: inner stars turn faster than outer ones, so the arms wind as it swirls
    float r = length(p.xz);
    float ang = uSpin * (0.35 + 2.4 / (r * .55 + 1.));
    float c = cos(ang), s = sin(ang);
    p.xz = mat2(c, -s, s, c) * p.xz;
    p.y += sin(uTime * 1.3 + aSeed.x * 20.) * .03;
  } else if (uMode < 1.5) {
    // stars that break into dust: each star is four motes that drift apart and stream past us
    vec3 dir = normalize(aSeed.xyz - .5 + 1e-4);
    p += dir * uDust * (1.2 + aSeed.w * 3.);
    float z0 = p.z;
    p.z = mod(p.z + uTravel * (0.6 + aSeed.w * .8) * uDust + 90., 180.) - 90.;
    a = smoothstep(0., .15, uOpacity) * (.55 + .45 * sin(uTime * (1.5 + aSeed.w * 3.) + aSeed.x * 30.));
  } else {
    // the dust stream: a tube of light we fly through
    p.z = mod(p.z + uTravel, 150.) - 146.;
    a = smoothstep(-146., -110., p.z) * smoothstep(3., -1.5, p.z);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float size = aSize;
  if (uMode > .5 && uMode < 1.5) size *= mix(1., .45, uDust);
  gl_PointSize = clamp(size * uPx / max(-mv.z, .1), 0., 64.);
  gl_Position = projectionMatrix * mv;
  vColor = color;
  vAlpha = a * uOpacity * smoothstep(.2, 1.4, -mv.z);
}`;
const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec2 q = gl_PointCoord - .5;
  float d = dot(q, q);
  float a = exp(-d * 24.) + exp(-d * 90.) * .8;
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
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vColor = color;
  vAlpha = uOpacity * (1. - aEnd * .9) * smoothstep(-146., -100., p.z) * smoothstep(2., -2., p.z);
}`;
const LINE_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){ gl_FragColor = vec4(vColor * vAlpha, 1.); }`;

const NOISE = /* glsl */ `
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * n3(p); p = p * 2.07 + 1.3; a *= .5; } return v; }
`;

const TUNNEL_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const TUNNEL_FRAG = /* glsl */ `
uniform float uTravel, uTime, uOpacity, uTwist;
varying vec2 vUv;
${NOISE}
vec3 palette(float k){
  // gold, violet, teal, rose, sapphire: the colours of the passage
  vec3 c = mix(vec3(1., .66, .2), vec3(.55, .2, 1.), smoothstep(.0, .25, k));
  c = mix(c, vec3(.1, .85, .8), smoothstep(.25, .5, k));
  c = mix(c, vec3(1., .3, .62), smoothstep(.5, .75, k));
  c = mix(c, vec3(.25, .45, 1.), smoothstep(.75, 1., k));
  return c;
}
void main(){
  float depth = (1. - vUv.y) * 200.;          // 0 at the mouth (near us), 200 far ahead
  float f = depth * .045 - uTravel * .045;
  float a = vUv.x * 6.2831853 + depth * .018 + uTwist;
  vec3 q = vec3(cos(a) * 1.6, sin(a) * 1.6, f);
  float n = fbm(q);
  float n2 = fbm(q * 2.4 + vec3(4.1, 1.7, f * .3));
  float hue = fract(fbm(q * .6 + 7.) * 1.7 + uTime * .05);
  vec3 col = palette(hue) * pow(n, 2.6) * 1.15;
  col += vec3(1., .82, .5) * pow(1. - abs(n2 - .5) * 2., 22.) * 1.1;    // fine golden filaments
  col += vec3(.8, .6, 1.) * pow(n2, 4.) * .45;
  float fade = smoothstep(0., 10., depth) * exp(-depth * .012);
  gl_FragColor = vec4(col * fade * uOpacity, 1.);
}`;

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const SKY_FRAG = /* glsl */ `
uniform float uEarth, uTime;
uniform vec3 uSun;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  // space: a deep night with a faint violet and blue nebula
  float neb = fbm(d * 2.2 + vec3(0., 0., uTime * .02));
  vec3 space = vec3(.004, .006, .02) + vec3(.06, .02, .12) * pow(neb, 3.) * 2. + vec3(.0, .04, .09) * pow(fbm(d * 4. + 3.), 4.) * 2.;
  // the Earth's sky at golden hour: high blue-violet, amber at the horizon, the sun low ahead
  float h = d.y;
  vec3 sky = mix(vec3(.95, .55, .2), vec3(.22, .2, .42), smoothstep(-.05, .55, h));
  sky = mix(sky, vec3(1., .72, .38), smoothstep(.12, -.1, h));
  float s = max(dot(d, normalize(uSun)), 0.);
  sky += vec3(1., .75, .4) * pow(s, 8.) * .9 + vec3(1., .92, .75) * pow(s, 300.) * 6.;
  float cl = fbm(vec3(d.xz / max(h + .25, .08) * 1.2, uTime * .02));
  sky = mix(sky, vec3(1., .78, .55) * (.7 + .5 * s), smoothstep(.55, .8, cl) * smoothstep(.0, .3, h) * .5);
  gl_FragColor = vec4(mix(space, sky, uEarth), 1.);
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
    const b = 0.10 + r() * 0.1;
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
    uniforms: {
      uPx: { value: px },
      uTime: { value: 0 },
      uSpin: { value: 0 },
      uDust: { value: 0 },
      uTravel: { value: 0 },
      uMode: { value: mode },
      uOpacity: { value: 0 },
      uFade: { value: 0 },
    },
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

export function createPassage(canvas: HTMLCanvasElement, small: boolean): PassageScene {
  const renderer = new WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance', alpha: false });
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x020308, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1400);
  const rig = new Group(); // carries the camera and everything in space
  scene.add(rig);
  rig.add(camera);
  const px = () => window.innerHeight * dpr * 0.5 / Math.tan((camera.fov * Math.PI) / 360);

  /* the sky: deep space, then golden hour over the Amazon */
  const SUN = new Vector3(0.32, 0.1, -1).normalize();
  const sky = new Mesh(
    new SphereGeometry(1000, 48, 24),
    new ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: { uEarth: { value: 0 }, uTime: { value: 0 }, uSun: { value: SUN } },
      side: BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  /* 1. the galaxy that surrounds the visitor */
  const r1 = rng(11);
  const G = small ? 26000 : 70000;
  const gp = new Float32Array(G * 3), gc = new Float32Array(G * 3), gs = new Float32Array(G), gseed = new Float32Array(G * 4);
  const core = lin('#ffe6b8'), gold = lin('#f2b35a'), violet = lin('#8b5cff'), blue = lin('#4f7dff'), rose = lin('#ff6fae'), teal = lin('#38d6c9');
  const tmp = new Color();
  for (let i = 0; i < G; i++) {
    const arm = i % 4;
    const rr = 0.4 + Math.pow(r1(), 1.25) * 18;
    const spread = gauss(r1) * (0.28 + 1.1 / (rr + 1)) + gauss(r1) * 0.12;
    const a = (arm / 4) * TAU + Math.log(rr + 1) * 2.1 + spread;
    const y = gauss(r1) * (0.45 * Math.exp(-rr * 0.35) + 0.12);
    gp[i * 3] = Math.cos(a) * rr;
    gp[i * 3 + 1] = y;
    gp[i * 3 + 2] = Math.sin(a) * rr;
    const k = clamp(rr / 14);
    tmp.copy(core).lerp(gold, smooth(0, 0.18, k)).lerp(violet, smooth(0.15, 0.6, k)).lerp(blue, smooth(0.55, 1, k));
    const pick = r1();
    if (pick > 0.94) tmp.copy(rose);
    else if (pick > 0.9) tmp.copy(teal);
    else if (pick > 0.86) tmp.copy(gold);
    const br = (0.6 + r1() * 0.6) * mix(0.22, 0.75, smooth(0, 6, rr));
    gc[i * 3] = tmp.r * br;
    gc[i * 3 + 1] = tmp.g * br;
    gc[i * 3 + 2] = tmp.b * br;
    gs[i] = (r1() > 0.985 ? 0.22 : 0.05 + r1() * 0.06) * (small ? 1.25 : 1);
    gseed[i * 4] = r1();
  }
  const ggeo = new BufferGeometry();
  ggeo.setAttribute('position', new BufferAttribute(gp, 3));
  ggeo.setAttribute('color', new BufferAttribute(gc, 3));
  ggeo.setAttribute('aSize', new BufferAttribute(gs, 1));
  ggeo.setAttribute('aSeed', new BufferAttribute(gseed, 4));
  const gmat = pointsMaterial(0, px());
  const galaxy = new Points(ggeo, gmat);
  galaxy.frustumCulled = false;
  const galaxyHold = new Group();
  galaxyHold.add(galaxy);
  rig.add(galaxyHold);
  const coreGlow = new Sprite(
    new SpriteMaterial({
      map: glowTexture([[0, 'rgba(255,248,230,1)'], [0.18, 'rgba(255,214,150,0.75)'], [0.45, 'rgba(190,120,255,0.22)'], [1, 'rgba(0,0,0,0)']]),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  coreGlow.scale.setScalar(2.5);
  galaxyHold.add(coreGlow);

  /* 2. stars all around, which break into dust */
  const r2 = rng(23);
  const S = small ? 1400 : 3200;
  const sp = new Float32Array(S * 4 * 3), sc = new Float32Array(S * 4 * 3), ss = new Float32Array(S * 4), sseed = new Float32Array(S * 4 * 4);
  const starCols = [lin('#fff4dc'), lin('#cfe0ff'), lin('#ffd59a'), lin('#d9c4ff'), lin('#9ff3ea')];
  for (let i = 0; i < S; i++) {
    const u = r2() * 2 - 1, th = r2() * TAU, rad = 30 + r2() * 55;
    const x = Math.sqrt(1 - u * u) * Math.cos(th) * rad, y = u * rad, z = Math.sqrt(1 - u * u) * Math.sin(th) * rad;
    const col = starCols[Math.floor(r2() * starCols.length)];
    const sz = (r2() > 0.96 ? 1.1 : 0.35 + r2() * 0.35) * (small ? 1.2 : 1);
    const w = r2();
    for (let m = 0; m < 4; m++) {
      const j = i * 4 + m;
      sp[j * 3] = x; sp[j * 3 + 1] = y; sp[j * 3 + 2] = z;
      sc[j * 3] = col.r * 0.4; sc[j * 3 + 1] = col.g * 0.4; sc[j * 3 + 2] = col.b * 0.4;
      ss[j] = sz;
      sseed[j * 4] = r2(); sseed[j * 4 + 1] = r2(); sseed[j * 4 + 2] = r2(); sseed[j * 4 + 3] = m === 0 ? w : r2();
    }
  }
  const sgeo = new BufferGeometry();
  sgeo.setAttribute('position', new BufferAttribute(sp, 3));
  sgeo.setAttribute('color', new BufferAttribute(sc, 3));
  sgeo.setAttribute('aSize', new BufferAttribute(ss, 1));
  sgeo.setAttribute('aSeed', new BufferAttribute(sseed, 4));
  const smat = pointsMaterial(1, px());
  const stars = new Points(sgeo, smat);
  stars.frustumCulled = false;
  rig.add(stars);

  /* 3. the stream of dust and light we travel through */
  const r3 = rng(37);
  const D = small ? 3500 : 9000;
  const dp = new Float32Array(D * 3), dc = new Float32Array(D * 3), ds = new Float32Array(D), dseed = new Float32Array(D * 4);
  const dustCols = [lin('#ffcf7a'), lin('#ffe3ad'), lin('#9b6bff'), lin('#5fe3d4'), lin('#ff7fb8'), lin('#7aa2ff')];
  for (let i = 0; i < D; i++) {
    const a = r3() * TAU, rad = 0.8 + Math.pow(r3(), 0.6) * 6.5;
    dp[i * 3] = Math.cos(a) * rad;
    dp[i * 3 + 1] = Math.sin(a) * rad;
    dp[i * 3 + 2] = -r3() * 150;
    const col = dustCols[r3() < 0.45 ? Math.floor(r3() * 2) : Math.floor(r3() * dustCols.length)];
    const br = 0.5 + r3() * 0.7;
    dc[i * 3] = col.r * br; dc[i * 3 + 1] = col.g * br; dc[i * 3 + 2] = col.b * br;
    ds[i] = (0.05 + r3() * 0.08) * (small ? 1.3 : 1);
  }
  const dgeo = new BufferGeometry();
  dgeo.setAttribute('position', new BufferAttribute(dp, 3));
  dgeo.setAttribute('color', new BufferAttribute(dc, 3));
  dgeo.setAttribute('aSize', new BufferAttribute(ds, 1));
  dgeo.setAttribute('aSeed', new BufferAttribute(dseed, 4));
  const dmat = pointsMaterial(2, px());
  const dust = new Points(dgeo, dmat);
  dust.frustumCulled = false;
  rig.add(dust);

  // streaks of light that lengthen with our speed
  const L = small ? 500 : 1300;
  const lp = new Float32Array(L * 6), lc = new Float32Array(L * 6), le = new Float32Array(L * 2);
  for (let i = 0; i < L; i++) {
    const a = r3() * TAU, rad = 1.2 + Math.pow(r3(), 0.5) * 5.5, z = -r3() * 150;
    const col = dustCols[Math.floor(r3() * dustCols.length)];
    for (let e = 0; e < 2; e++) {
      const j = i * 2 + e;
      lp[j * 3] = Math.cos(a) * rad; lp[j * 3 + 1] = Math.sin(a) * rad; lp[j * 3 + 2] = z;
      lc[j * 3] = col.r; lc[j * 3 + 1] = col.g; lc[j * 3 + 2] = col.b;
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
  rig.add(streaks);

  /* 4. the tunnel of living light */
  const tgeo = new CylinderGeometry(5, 5, 200, small ? 48 : 96, small ? 120 : 220, true);
  tgeo.rotateX(Math.PI / 2); // along z
  tgeo.translate(0, 0, -98);
  const tmat = new ShaderMaterial({
    vertexShader: TUNNEL_VERT,
    fragmentShader: TUNNEL_FRAG,
    uniforms: { uTravel: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uTwist: { value: 0 } },
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const tunnel = new Mesh(tgeo, tmat);
  tunnel.frustumCulled = false;
  rig.add(tunnel);
  const tunnelEnd = new Sprite(
    new SpriteMaterial({
      map: glowTexture([[0, 'rgba(255,250,235,1)'], [0.25, 'rgba(255,205,140,0.6)'], [0.6, 'rgba(150,100,255,0.15)'], [1, 'rgba(0,0,0,0)']]),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  tunnelEnd.position.set(0, 0, -120);
  tunnelEnd.scale.setScalar(40);
  rig.add(tunnelEnd);

  /* 5. the clouds, between the stars and the forest */
  const r5 = rng(51);
  const cloudTex = [cloudTexture(3), cloudTexture(8), cloudTexture(17)];
  const clouds: { s: Sprite; m: SpriteMaterial; base: number }[] = [];
  const C = small ? 44 : 90;
  const cloudGroup = new Group();
  for (let i = 0; i < C; i++) {
    const m = new SpriteMaterial({ map: cloudTex[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0, rotation: r5() * TAU });
    const s = new Sprite(m);
    const yy = 70 + r5() * 170;
    s.position.set((r5() - 0.5) * 150, yy, 95 + (r5() - 0.5) * 120 - (240 - yy) * 0.2);
    const sz = 50 + r5() * 70;
    s.scale.set(sz, sz * 0.8, 1);
    cloudGroup.add(s);
    clouds.push({ s, m, base: 0.75 + r5() * 0.25 });
  }
  scene.add(cloudGroup);

  /* 6. the rainforest canopy in golden light, with a river winding through it */
  const forest = new Group();
  scene.add(forest);
  const river = (z: number) => Math.sin(z * 0.018) * 22 + Math.sin(z * 0.047 + 1.3) * 7;
  const ground = new Mesh(new PlaneGeometry(900, 900), new MeshStandardMaterial({ color: lin('#2c4a1c'), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.5, -150);
  forest.add(ground);
  // the river: a ribbon of sky-gold water
  const RZ = 220;
  const rg = new BufferGeometry();
  const rv = new Float32Array((RZ + 1) * 2 * 3);
  const ri: number[] = [];
  for (let i = 0; i <= RZ; i++) {
    const z = 200 - i * 3;
    const x = river(z), w = 6 + Math.sin(i * 0.3) * 1.2;
    rv.set([x - w, 0.6, z, x + w, 0.6, z], i * 6);
    if (i < RZ) ri.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  rg.setAttribute('position', new BufferAttribute(rv, 3));
  rg.setIndex(ri);
  const waterMat = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun, uFog;
      uniform float uDensity, uTime;
      varying vec3 vW;
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        // ripples on the surface
        vec3 n = normalize(vec3(sin(vW.x * .9 + uTime * 1.3) * .05 + sin(vW.z * 1.7 - uTime) * .04, 1., sin(vW.z * .7 + uTime * .9) * .05));
        vec3 r = reflect(v, n);
        float fres = pow(1. - max(dot(-v, n), 0.), 3.);
        // (linear colour) dark forest water that mirrors the golden sky
        vec3 skyc = mix(vec3(.95, .52, .18), vec3(.45, .3, .25), clamp(r.y * 1.6, 0., 1.));
        float sheen = .5 + .5 * sin(vW.z * .35 + vW.x * .2 + uTime * .8);
        vec3 col = mix(vec3(.025, .03, .02), skyc, .12 + .1 * sheen + .7 * fres);
        col += vec3(1., .82, .5) * pow(max(dot(r, normalize(uSun)), 0.), 60.) * 2.2;
        float d = length(vW - cameraPosition);
        float fog = 1. - exp(-uDensity * uDensity * d * d);
        gl_FragColor = vec4(mix(col, uFog, fog), 1.);
      }`,
    uniforms: { uSun: { value: new Vector3(0.32, 0.1, -1).normalize() }, uFog: { value: lin('#e2a45c') }, uDensity: { value: 0 }, uTime: { value: 0 } },
    side: DoubleSide,
  });
  const water = new Mesh(rg, waterMat);
  forest.add(water);
  // the trees: soft crowns, each of several overlapping lobes
  const crownGeo = new IcosahedronGeometry(1, small ? 1 : 2);
  const crownMat = new MeshStandardMaterial({ roughness: 0.92, metalness: 0, flatShading: false });
  crownMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wob = sin(position.x * 4.1 + instanceMatrix[3].x * .3) * sin(position.y * 3.7 + instanceMatrix[3].z * .2) * sin(position.z * 4.3);
       float wob2 = sin(position.x * 11.3 + position.z * 7.1) * sin(position.y * 9.7 - position.x * 5.3);
       transformed += normal * (wob * .2 + wob2 * .06);
       vWob = wob * .5 + wob2 * .5;`,
    );
    sh.vertexShader = 'varying float vWob;\n' + sh.vertexShader;
    sh.fragmentShader = 'varying float vWob;\n' + sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       diffuseColor.rgb *= .82 + .36 * vWob;`,
    );
  };
  const TREES = small ? 1000 : 2800;
  const LOBES = 4;
  const crowns = new InstancedMesh(crownGeo, crownMat, TREES * LOBES);
  const r6 = rng(77);
  const o = new Object3D();
  const leaf = [lin('#3f7a2c'), lin('#4f8a32'), lin('#62973a'), lin('#86a03c'), lin('#357030'), lin('#a3923e')];
  let n = 0;
  for (let i = 0; i < TREES; i++) {
    const z = 200 - r6() * 560;
    let x = (r6() - 0.5) * 300;
    const rx = river(z);
    if (Math.abs(x - rx) < 13) x += Math.sign(x - rx || 1) * (13 + r6() * 6);
    const tall = r6() > 0.93 ? 1.8 : 1;
    const sz = (2.6 + r6() * 2.8) * tall;
    const h = 2 + r6() * 4 * tall + (tall > 1 ? 4 : 0);
    const col = leaf[Math.floor(r6() * leaf.length)];
    for (let k = 0; k < LOBES; k++) {
      o.position.set(x + (r6() - 0.5) * sz * 1.1, h + (r6() - 0.2) * sz * 0.4, z + (r6() - 0.5) * sz * 1.1);
      o.scale.set(sz * (0.42 + r6() * 0.3), sz * (0.34 + r6() * 0.22), sz * (0.42 + r6() * 0.3));
      o.rotation.set(r6() * 3, r6() * 3, r6() * 3);
      o.updateMatrix();
      crowns.setMatrixAt(n, o.matrix);
      tmp.copy(col).multiplyScalar(0.85 + r6() * 0.35);
      crowns.setColorAt(n, tmp);
      n++;
    }
  }
  crowns.instanceMatrix.needsUpdate = true;
  forest.add(crowns);
  // golden motes drifting in the sunlight above the trees
  const r7 = rng(91);
  const M = small ? 700 : 1800;
  const mp = new Float32Array(M * 3), mc = new Float32Array(M * 3), ms = new Float32Array(M), mseed = new Float32Array(M * 4);
  for (let i = 0; i < M; i++) {
    mp[i * 3] = (r7() - 0.5) * 120;
    mp[i * 3 + 1] = 6 + r7() * 40;
    mp[i * 3 + 2] = 130 - r7() * 170;
    const c = r7() > 0.8 ? lin('#fff1cf') : lin('#ffc768');
    mc[i * 3] = c.r * 0.9; mc[i * 3 + 1] = c.g * 0.9; mc[i * 3 + 2] = c.b * 0.9;
    ms[i] = 0.12 + r7() * 0.2;
    mseed[i * 4] = r7();
  }
  const mgeo = new BufferGeometry();
  mgeo.setAttribute('position', new BufferAttribute(mp, 3));
  mgeo.setAttribute('color', new BufferAttribute(mc, 3));
  mgeo.setAttribute('aSize', new BufferAttribute(ms, 1));
  mgeo.setAttribute('aSeed', new BufferAttribute(mseed, 4));
  const mmat = pointsMaterial(0, px()); // mode 0 with no spin: gentle bobbing
  const motes = new Points(mgeo, mmat);
  motes.frustumCulled = false;
  forest.add(motes);

  const sunLight = new DirectionalLight(lin('#ffc98a'), 4.5);
  sunLight.position.copy(SUN).multiplyScalar(100);
  scene.add(sunLight);
  scene.add(sunLight.target);
  const hemi = new HemisphereLight(lin('#ffe2b0'), lin('#2a3a1c'), 1.9);
  scene.add(hemi);
  const fogCol = lin('#e2a45c');
  scene.fog = new FogExp2(fogCol.getHex(), 0);

  /* post: a soft bloom on larger screens, tone mapping everywhere */
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = small ? null : new UnrealBloomPass(new Vector2(window.innerWidth, window.innerHeight), 0.7, 0.5, 0.72);
  if (bloom) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const camPos = new Vector3();

  function render(t: number) {
    const tr = travel(t) * 62;

    /* the camera: in space, still and turning slowly; then falling to the Earth and flying over the forest */
    const fall = easeIO(smooth(P.fall, P.canopy + 1.4, t));
    rig.position.set(
      mix(0, river(70) + 6, smooth(P.fall, P.canopy + 2, t)),
      mix(300, 40, fall),
      mix(150, 110, smooth(P.fall, P.canopy, t)) - Math.max(0, t - P.canopy) * 10,
    );
    const pitchDown = smooth(P.slow, P.fall + 0.9, t);
    const level = smooth(P.canopy - 0.9, P.canopy + 1.3, t);
    camera.rotation.order = 'YXZ';
    camera.rotation.x = mix(mix(-0.06, -1.3, pitchDown), -0.3, level) + Math.sin(t * 0.7) * 0.01;
    camera.rotation.y = mix(0, 0.08, level) + Math.sin(t * 0.4) * 0.01 * level;
    // the visitor turns with the galaxy as it swirls, and rolls through the tunnel
    camera.rotation.z = 0.05 * Math.sin(spin(t) * 0.35) + smooth(P.dive, P.core, t) * (1 - smooth(P.slow - 0.4, P.fall, t)) * Math.sin(t * 1.1) * 0.35;
    camera.fov = 62 + 18 * smooth(P.dive, P.core, t) * (1 - smooth(P.core + 0.4, P.slow, t)) + 6 * Math.sin(Math.PI * smooth(P.fall, P.canopy, t));
    camera.updateProjectionMatrix();

    /* the galaxy: it swirls around us, then we fall into its core */
    const dive = easeIn(smooth(P.dive, P.core, t));
    galaxyHold.position.set(0, mix(-0.9, 0, dive), mix(-8, 4, dive));
    galaxyHold.rotation.set(mix(0.07, 1.3, dive), 0, 0);
    const gIn = smooth(0, 0.7, t);
    const gOut = 1 - smooth(P.core - 0.25, P.core + 0.15, t);
    gmat.uniforms.uSpin.value = spin(t);
    gmat.uniforms.uTime.value = t;
    gmat.uniforms.uOpacity.value = gIn * gOut;
    galaxy.visible = gIn * gOut > 0.001;
    coreGlow.scale.setScalar(mix(2.4, 18, dive));
    coreGlow.material.opacity = gIn * gOut * mix(0.45, 0.55, dive);
    coreGlow.visible = galaxy.visible;

    /* stars appear, then break into dust that streams past */
    const sIn = smooth(0.1, 0.9, t);
    const sOut = 1 - smooth(P.core + 0.3, P.slow + 0.2, t);
    const dustK = smooth(P.dust, P.dive + 0.4, t);
    smat.uniforms.uDust.value = dustK;
    smat.uniforms.uTravel.value = tr * 0.7;
    smat.uniforms.uTime.value = t;
    smat.uniforms.uOpacity.value = sIn * sOut;
    stars.visible = sIn * sOut > 0.001;

    // the stars of the cosmos, as the light slows (the same stars, reborn calm)
    const calm = smooth(P.slow - 0.3, P.slow + 0.4, t) * (1 - smooth(P.fall + 0.3, P.fall + 1.1, t));

    const dIn = smooth(P.dust, P.dive, t);
    const dOut = 1 - smooth(P.slow, P.fall + 0.4, t);
    dmat.uniforms.uTravel.value = tr;
    dmat.uniforms.uOpacity.value = dIn * dOut * 0.8 + calm * 0.5;
    dust.visible = dIn * dOut + calm > 0.001;
    const sp = speed(t);
    lmat.uniforms.uTravel.value = tr;
    lmat.uniforms.uLen.value = sp * 9;
    lmat.uniforms.uOpacity.value = smooth(P.dive - 0.4, P.core - 0.3, t) * (1 - smooth(P.slow - 0.5, P.slow + 0.2, t)) * 0.5;
    streaks.visible = lmat.uniforms.uOpacity.value > 0.001;

    /* the tunnel */
    const tun = smooth(P.core - 0.45, P.core + 0.25, t) * (1 - smooth(P.slow - 0.5, P.slow + 0.4, t));
    tmat.uniforms.uTravel.value = tr;
    tmat.uniforms.uTime.value = t;
    tmat.uniforms.uTwist.value = t * 0.6;
    tmat.uniforms.uOpacity.value = tun * 0.6;
    tunnel.visible = tun > 0.001;
    tunnelEnd.material.opacity = tun * 0.45 + 0.6 * smooth(P.slow - 0.6, P.slow, t) * (1 - smooth(P.slow, P.fall, t));
    tunnelEnd.visible = tunnelEnd.material.opacity > 0.001;

    /* the sky: space gives way to golden hour */
    const earth = smooth(P.fall - 0.1, P.fall + 1.2, t);
    (sky.material as ShaderMaterial).uniforms.uEarth.value = earth;
    (sky.material as ShaderMaterial).uniforms.uTime.value = t;
    camera.getWorldPosition(camPos);
    sky.position.copy(camPos);

    /* the clouds: lit blue-silver from above, gold as we sink towards the sun-warmed forest */
    const cl = smooth(P.fall + 0.1, P.fall + 0.6, t) * (1 - smooth(P.canopy + 0.2, P.canopy + 1.2, t));
    cloudGroup.visible = cl > 0.001;
    if (cloudGroup.visible) {
      const warm = smooth(P.fall + 0.4, P.canopy, t);
      for (const c of clouds) {
        const d = c.s.position.distanceTo(camPos);
        const near = smooth(18, 70, d);
        c.m.opacity = cl * c.base * near * 0.55;
        c.m.color.setRGB(mix(0.62, 1.1, warm), mix(0.66, 0.78, warm), mix(0.86, 0.5, warm));
      }
    }

    /* the forest */
    const f = smooth(P.fall + 0.6, P.canopy, t);
    forest.visible = f > 0.001;
    scene.fog!.color.copy(fogCol);
    (scene.fog as FogExp2).density = mix(0.0, 0.0062, f);
    mmat.uniforms.uTime.value = t;
    waterMat.uniforms.uTime.value = t;
    waterMat.uniforms.uDensity.value = (scene.fog as FogExp2).density;
    mmat.uniforms.uOpacity.value = smooth(P.canopy - 0.3, P.canopy + 1, t);
    sunLight.intensity = 4.5 * f;
    hemi.intensity = 1.9 * f;

    if (bloom) bloom.strength = mix(0.75, 0.3, earth);
    renderer.toneMappingExposure = mix(1.1, 0.95, earth);
    composer.render();
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const p = px();
    for (const m of [gmat, smat, dmat, mmat]) m.uniforms.uPx.value = p;
  }

  function dispose() {
    scene.traverse((ob) => {
      const m = ob as Mesh;
      m.geometry?.dispose();
      const mat = m.material as any;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x: any) => { x.map?.dispose(); x.dispose(); });
    });
    composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { render, resize, dispose };
}
