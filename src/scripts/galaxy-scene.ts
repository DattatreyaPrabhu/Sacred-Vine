/**
 * The galaxy behind the orbiting package cards (owner brief, 2026-12-16, owner image 1):
 * a long, near edge-on disc of fine white-blue stardust running diagonally across the dark,
 * a rust-orange dust rim on its near edge, blue sparkles at its outskirts, and at its heart a
 * glowing lattice cube (blue on the left, red on the right) with streams of light running in.
 * Real 3D (Three.js): the disc turns slowly (inner stars faster), the cube sways, and the whole
 * scene leans a little towards the cursor. Every frame is a pure function of (t, pointer).
 * Controller: src/scripts/horizon.ts (it also drives the sunrise below).
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';

export interface GalaxyScene {
  /** t in seconds; px/py = pointer, -1..1 */
  render(t: number, px: number, py: number): void;
  /** canvas size in CSS px, and where the heart sits (CSS px within the canvas) and how big the cube is */
  layout(w: number, h: number, cx: number, cy: number, cube: number): void;
  dispose(): void;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/* ---------- Shaders ---------- */
const DUST_VERT = /* glsl */ `
attribute vec3 aDisc;   // radius, angle, height
attribute vec3 color;
attribute vec2 aSz;     // size, twinkle seed
uniform float uTime, uPx;
varying vec3 vColor;
varying float vA;
void main(){
  float r = aDisc.x;
  // differential rotation: the inner disc turns faster
  float a = aDisc.y + uTime * .05 / (.35 + r);
  vec3 p = vec3(cos(a) * r, aDisc.z, sin(a) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float tw = .72 + .28 * sin(uTime * (.8 + aSz.y * 2.4) + aSz.y * 60.);
  vA = tw;
  vColor = color;
  gl_PointSize = max(aSz.x * uPx, 1.);
}`;
const DUST_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vA;
void main(){
  vec2 d = gl_PointCoord - .5;
  float r = dot(d, d) * 4.;
  float a = exp(-r * 3.2);
  gl_FragColor = vec4(vColor * a * vA, 1.);
}`;

const BG_FRAG = /* glsl */ `
varying vec3 vColor;
void main(){
  vec2 d = gl_PointCoord - .5;
  gl_FragColor = vec4(vColor * exp(-dot(d, d) * 12.8), 1.);
}`;

/** soft haze along the disc, so the dust reads as one luminous band */
const HAZE_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HAZE_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uGain;
void main(){
  float r = length(vUv);
  float ring = exp(-pow((r - .82) / .2, 2.)) * .8 + exp(-pow(r / .5, 2.)) * .18;
  float edge = smoothstep(1.05, .9, r);
  vec3 col = mix(vec3(.55, .62, .85), vec3(.95, .92, 1.), ring);
  gl_FragColor = vec4(col * ring * edge * uGain, 1.);
}`;

const NODE_VERT = /* glsl */ `
attribute vec3 color;
attribute float aSize;
uniform float uPx, uTime;
varying vec3 vColor;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  vColor = color;
  gl_PointSize = aSize * uPx;
}`;
const NODE_FRAG = /* glsl */ `
varying vec3 vColor;
void main(){
  vec2 d = gl_PointCoord - .5;
  float r = length(d) * 2.;
  float core = smoothstep(.32, .0, r);
  float glow = exp(-r * r * 6.) * .55;
  gl_FragColor = vec4(vColor * (glow + core * 1.4) + vec3(1.) * core * core * .5, 1.);
}`;
const LINE_VERT = /* glsl */ `
attribute vec3 color;
varying vec3 vColor;
void main(){ vColor = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const LINE_FRAG = /* glsl */ `
varying vec3 vColor;
uniform float uGain;
void main(){ gl_FragColor = vec4(vColor * uGain, 1.); }`;

/* ---------- Colours ---------- */
const BLUE: [number, number, number] = [0.25, 0.5, 1.0];
const VIOLET: [number, number, number] = [0.62, 0.5, 1.0];
const RED: [number, number, number] = [1.0, 0.28, 0.32];
function gridColor(x: number): [number, number, number] {
  // x: 0 (left, blue) … 1 (right, red), through a pale violet middle
  const a = x < 0.5 ? BLUE : VIOLET;
  const b = x < 0.5 ? VIOLET : RED;
  const k = x < 0.5 ? x * 2 : (x - 0.5) * 2;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function createGalaxy(canvas: HTMLCanvasElement, small: boolean): GalaxyScene {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(11, 1, 0.1, 400);
  camera.position.set(0, 0, 40); // far and narrow: little perspective, like a telescope

  /* ---------- The disc ---------- */
  const R = 1; // the disc is unit-sized; the group is scaled in layout()
  const rand = rng(7);
  const gauss = () => {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const N = small ? 70000 : 190000;
  const disc = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const sz = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const k = rand();
    let r: number, h: number, c: [number, number, number], s: number;
    if (k < 0.66) {
      // the bright body: a broad ring brightest towards its outer edge
      r = R * (0.32 + 0.7 * Math.pow(rand(), 0.55));
      h = gauss() * 0.018 * (1.2 - r);
      const w = 0.72 + rand() * 0.28;
      const blue = rand() * 0.12;
      c = [w * (0.86 - blue), w * (0.9 - blue * 0.4), w];
      s = 0.7 + rand() * 0.9;
    } else if (k < 0.78) {
      // the thin bright rim
      r = R * (0.96 + gauss() * 0.018);
      h = gauss() * 0.006;
      const w = 0.85 + rand() * 0.15;
      c = [w * 0.92, w * 0.95, w];
      s = 0.8 + rand() * 0.8;
    } else if (k < 0.89) {
      // rust-orange dust along the outer edge (shows on the near side)
      r = R * (1.0 + Math.abs(gauss()) * 0.035);
      h = -0.012 + gauss() * 0.012;
      const w = 0.8 + rand() * 0.5;
      c = [w, w * 0.48, w * 0.22];
      s = 0.8 + rand() * 1.1;
    } else if (k < 0.95) {
      // blue sparkles at the outskirts
      r = R * (0.9 + Math.abs(gauss()) * 0.16);
      h = gauss() * 0.04;
      const w = 0.6 + rand() * 0.4;
      c = [w * 0.35, w * 0.6, w];
      s = 1.2 + rand() * 1.6;
    } else {
      // a faint inner glow, sparse
      r = R * Math.pow(rand(), 0.8) * 0.4;
      h = gauss() * 0.02;
      const w = 0.35 + rand() * 0.3;
      c = [w * 0.8, w * 0.85, w];
      s = 0.7 + rand() * 0.6;
    }
    disc[i * 3] = r;
    disc[i * 3 + 1] = rand() * Math.PI * 2;
    disc[i * 3 + 2] = h;
    const dim = small ? 0.85 : 0.7; // fewer, slightly brighter grains on phones
    col[i * 3] = c[0] * dim;
    col[i * 3 + 1] = c[1] * dim;
    col[i * 3 + 2] = c[2] * dim;
    sz[i * 2] = s;
    sz[i * 2 + 1] = rand();
  }
  const dgeo = new BufferGeometry();
  dgeo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3)); // unused, the shader builds positions
  dgeo.setAttribute('aDisc', new BufferAttribute(disc, 3));
  dgeo.setAttribute('color', new BufferAttribute(col, 3));
  dgeo.setAttribute('aSz', new BufferAttribute(sz, 2));
  dgeo.boundingSphere = null;
  const dmat = new ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: { uTime: { value: 0 }, uPx: { value: dpr } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const dust = new Points(dgeo, dmat);
  dust.frustumCulled = false;

  const hmat = new ShaderMaterial({
    vertexShader: HAZE_VERT,
    fragmentShader: HAZE_FRAG,
    uniforms: { uGain: { value: 0.2 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const haze = new Mesh(new PlaneGeometry(2.3, 2.3), hmat);
  haze.rotation.x = -Math.PI / 2; // in the disc's plane

  const galaxy = new Group(); // tilt + orientation
  const disk = new Group(); // the disc in its own plane
  disk.add(haze, dust);
  galaxy.add(disk);
  scene.add(galaxy);

  /* ---------- Background grain ---------- */
  const B = small ? 2500 : 6000;
  const bpos = new Float32Array(B * 3);
  const bcol = new Float32Array(B * 3);
  const bsz = new Float32Array(B);
  for (let i = 0; i < B; i++) {
    bpos[i * 3] = (rand() - 0.5) * 22;
    bpos[i * 3 + 1] = (rand() - 0.5) * 16;
    bpos[i * 3 + 2] = -10 - rand() * 10;
    const w = 0.12 + Math.pow(rand(), 4) * 0.7;
    const blue = rand() < 0.2 ? 0.25 : 0;
    bcol[i * 3] = w * (0.9 - blue);
    bcol[i * 3 + 1] = w * 0.93;
    bcol[i * 3 + 2] = w;
    bsz[i] = 1 + rand() * 1.2;
  }
  const bgeo = new BufferGeometry();
  bgeo.setAttribute('position', new BufferAttribute(bpos, 3));
  bgeo.setAttribute('color', new BufferAttribute(bcol, 3));
  bgeo.setAttribute('aSize', new BufferAttribute(bsz, 1));
  const nodeMat = () =>
    new ShaderMaterial({
      vertexShader: NODE_VERT,
      fragmentShader: NODE_FRAG,
      uniforms: { uPx: { value: dpr }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
  const bgMat = new ShaderMaterial({
    vertexShader: NODE_VERT,
    fragmentShader: BG_FRAG,
    uniforms: { uPx: { value: dpr }, uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const bg = new Points(bgeo, bgMat);
  bg.frustumCulled = false;
  scene.add(bg);

  /* ---------- The lattice cube at the heart ---------- */
  const cube = new Group();
  const G = 6; // cells per side
  const nodes: number[] = [];
  const ncol: number[] = [];
  const nsz: number[] = [];
  const lines: number[] = [];
  const lcol: number[] = [];
  const at = (i: number) => i / G - 0.5;
  const push = (arr: number[], v: number[]) => { for (const x of v) arr.push(x); };
  // nodes on the cube's surface, brighter on the front face and the side faces
  for (let i = 0; i <= G; i++)
    for (let j = 0; j <= G; j++)
      for (let k = 0; k <= G; k++) {
        const onX = i === 0 || i === G, onY = j === 0 || j === G, onZ = k === 0 || k === G;
        const edges = Number(onX) + Number(onY) + Number(onZ);
        if (edges === 0) continue;
        if (edges === 1 && (i + j + k) % 2) continue; // thin the faces out
        const x = at(i), y = at(j), z = at(k);
        push(nodes, [x, y, z]);
        const c = gridColor(i / G);
        const w = edges >= 2 ? 1 : 0.55;
        push(ncol, [c[0] * w, c[1] * w, c[2] * w]);
        nsz.push(edges >= 2 ? 5.5 : 3.6);
      }
  // lattice lines: every edge, and a grid on the front and back faces
  const seg = (a: number[], b: number[], ca: number, cb: number, w: number) => {
    push(lines, a);
    push(lines, b);
    const A = gridColor(ca), Bc = gridColor(cb);
    push(lcol, [A[0] * w, A[1] * w, A[2] * w]);
    push(lcol, [Bc[0] * w, Bc[1] * w, Bc[2] * w]);
  };
  for (let i = 0; i <= G; i++) {
    const u = at(i);
    for (const z of [-0.5, 0.5]) {
      seg([u, -0.5, z], [u, 0.5, z], i / G, i / G, z > 0 ? 0.42 : 0.18); // verticals
      seg([-0.5, u, z], [0.5, u, z], 0, 1, z > 0 ? 0.32 : 0.14); // horizontals
    }
    for (const x of [-0.5, 0.5]) {
      seg([x, u, -0.5], [x, u, 0.5], x < 0 ? 0 : 1, x < 0 ? 0 : 1, 0.22); // side faces
      seg([x, -0.5, at(i)], [x, 0.5, at(i)], x < 0 ? 0 : 1, x < 0 ? 0 : 1, 0.16);
    }
  }
  const ngeo = new BufferGeometry();
  ngeo.setAttribute('position', new BufferAttribute(new Float32Array(nodes), 3));
  ngeo.setAttribute('color', new BufferAttribute(new Float32Array(ncol), 3));
  ngeo.setAttribute('aSize', new BufferAttribute(new Float32Array(nsz), 1));
  const nMat = nodeMat();
  const nodePts = new Points(ngeo, nMat);
  nodePts.frustumCulled = false;
  const lgeo = new BufferGeometry();
  lgeo.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3));
  lgeo.setAttribute('color', new BufferAttribute(new Float32Array(lcol), 3));
  const lMat = new ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    uniforms: { uGain: { value: 0.9 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const lattice = new LineSegments(lgeo, lMat);
  lattice.frustumCulled = false;
  cube.add(lattice, nodePts);

  // streams of light curving in from the red face towards the heart
  const S = 16;
  const PER = small ? 14 : 22;
  const streams = Array.from({ length: S }, (_, s) => {
    const y0 = (s / (S - 1) - 0.5) * 0.92;
    const z0 = 0.5 - ((s * 7) % S) / S * 0.6;
    return {
      a: new Vector3(0.5, y0, z0),
      b: new Vector3(0.28, y0 * 0.55 + 0.04, 0.15),
      c: new Vector3(0.04, 0.02 + y0 * 0.08, -0.05),
      sp: 0.12 + ((s * 37) % 11) / 60,
    };
  });
  const spos = new Float32Array(S * PER * 3);
  const scol = new Float32Array(S * PER * 3);
  const ssz = new Float32Array(S * PER);
  const sgeo = new BufferGeometry();
  sgeo.setAttribute('position', new BufferAttribute(spos, 3));
  sgeo.setAttribute('color', new BufferAttribute(scol, 3));
  sgeo.setAttribute('aSize', new BufferAttribute(ssz, 1));
  const sMat = nodeMat();
  const streamPts = new Points(sgeo, sMat);
  streamPts.frustumCulled = false;
  cube.add(streamPts);
  const tmp = new Vector3();
  const bez = (s: (typeof streams)[number], u: number) => {
    const v = 1 - u;
    tmp.set(0, 0, 0)
      .addScaledVector(s.a, v * v)
      .addScaledVector(s.b, 2 * v * u)
      .addScaledVector(s.c, u * u);
    return tmp;
  };

  scene.add(cube);

  /* ---------- Layout ---------- */
  let W = 1, H = 1;
  const centre = new Vector3();
  let cubeWorld = 1;
  let worldPerPx = 1;
  let portrait = false;
  function layout(w: number, h: number, cx: number, cy: number, cubePx: number) {
    W = Math.max(1, w);
    H = Math.max(1, h);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    worldPerPx = visH / H;
    centre.set((cx - W / 2) * worldPerPx, -(cy - H / 2) * worldPerPx, 0);
    cubeWorld = cubePx * worldPerPx;
    portrait = W / H < 0.8;
    // the band runs the length of the stage, corner to corner
    const len = Math.hypot(W, H) * worldPerPx * (portrait ? 0.44 : 0.34);
    galaxy.scale.setScalar(Math.max(len, visH * 0.55));
  }

  function render(t: number, px: number, py: number) {
    dmat.uniforms.uTime.value = t;
    // the band: near edge-on (owner image 1), running diagonally
    galaxy.position.copy(centre);
    galaxy.rotation.set(0, 0, 0);
    disk.rotation.set(0.2 + py * 0.03, 0, 0); // the disc's plane is horizontal: a small tip shows it as a thin ellipse
    galaxy.rotation.z = (portrait ? -1.12 : -0.98) + px * 0.03;
    galaxy.rotation.y = px * 0.08;

    // the lattice cube: sways slowly, leans to the cursor
    cube.position.copy(centre);
    cube.scale.setScalar(cubeWorld);
    cube.rotation.set(0.1 + py * 0.12 + Math.sin(t * 0.21) * 0.04, -0.32 + Math.sin(t * 0.13) * 0.22 + px * 0.22, 0);
    const pulse = 0.85 + 0.15 * Math.sin(t * 1.1);
    lMat.uniforms.uGain.value = 0.75 * pulse;
    let o = 0;
    for (let s = 0; s < S; s++) {
      const st = streams[s];
      for (let k = 0; k < PER; k++) {
        const u = (k / PER + t * st.sp) % 1;
        const p = bez(st, u);
        spos[o * 3] = p.x;
        spos[o * 3 + 1] = p.y;
        spos[o * 3 + 2] = p.z;
        const c = gridColor(0.55 + p.x * 0.9);
        const fade = Math.sin(Math.PI * u);
        scol[o * 3] = c[0] * fade * 0.8;
        scol[o * 3 + 1] = c[1] * fade * 0.8;
        scol[o * 3 + 2] = c[2] * fade * 0.8;
        ssz[o] = 2.2 + 1.6 * fade;
        o++;
      }
    }
    sgeo.attributes.position.needsUpdate = true;
    sgeo.attributes.color.needsUpdate = true;
    sgeo.attributes.aSize.needsUpdate = true;

    bg.position.set(-px * 0.25, -py * 0.18, 0);
    camera.position.x = px * 0.7;
    camera.position.y = -py * 0.5;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  function dispose() {
    dgeo.dispose();
    bgeo.dispose();
    ngeo.dispose();
    lgeo.dispose();
    sgeo.dispose();
    [dmat, hmat, bgMat, nMat, lMat, sMat].forEach((m) => m.dispose());
    renderer.dispose();
  }

  return { render, layout, dispose };
}
