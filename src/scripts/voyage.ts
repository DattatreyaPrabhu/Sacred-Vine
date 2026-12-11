/**
 * The voyage: from the hub's galaxy into the Amazon (owner brief, 2026-12-11, revised).
 *
 * One continuous scene on a layer that lives outside <body>, so it carries on across the page change:
 *   1. click: the portal opens at once around the chosen card, which flies to the centre of it;
 *   2. through the portal: the galaxy swirls, light streams past, the card glows and is drawn in;
 *   3. the light slows into a field of stars, the cosmos;
 *   4. the Earth (NASA Blue Marble imagery) rises out of the stars and turns to Peru as we fall towards it;
 *   5. we descend through the clouds;
 *   6. the owner's aerial film of the Amazon River, about 15 seconds;
 *   7. "Welcome to the Amazon" (every voyage), which breaks into sparkles; the page fades into view.
 * A Skip button (and Esc) goes straight to the welcome. The new page loads underneath during step 2.
 * Reduced motion: no voyage; the page opens and the welcome fades in and out.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-voyage';
const WELCOMED = 'sv-welcomed';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: (k: string) => { try { sessionStorage.removeItem(k); } catch {} },
};

function tween(duration: number, step: (t: number) => void, until?: () => boolean) {
  return new Promise<void>((done) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - t0) / duration);
      step(t);
      if (t < 1 && !(until && until())) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- Timeline (seconds from the click) ---------- */
const T = {
  cardIn: 1.3, // the card reaches the heart of the portal
  nav: 2.2, // the new page starts loading underneath
  absorb: 6.2, // the card has been drawn into the light
  cosmos: 10.2, // the light has slowed into a field of stars
  earthIn: 9.0, // the Earth begins to rise
  earthEnd: 16.0, // close over Peru
  cloudEnd: 19.5, // out of the clouds
  aerialIn: 17.6, // the film shows through the thinning cloud
  welcome: 32.0, // ~15 s of the river from the air
};

/* ---------- Media ---------- */
const EARTH = { lg: '/media/voyage/earth-4k.webp', sm: '/media/voyage/earth-2k.webp' };
const FILM = {
  lg: '/media/voyage/amazon-aerial-1080.mp4',
  sm: '/media/voyage/amazon-aerial-720.mp4',
  poster: '/media/voyage/amazon-aerial-poster.webp',
};
const small = () => Math.min(window.innerWidth, window.innerHeight) < 700 || window.innerWidth < 900;
let earthImg: Promise<HTMLImageElement | null> | null = null;
function loadEarth() {
  if (!earthImg) {
    earthImg = new Promise((res) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = small() ? EARTH.sm : EARTH.lg;
    });
  }
  return earthImg;
}

/* ---------- The space shader: portal, stars, nebula and the Earth ---------- */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uSpeed, uWarp, uTunnel, uStars, uEarth, uDist, uLat, uLon, uCloud, uCore, uSpin, uHaveTex;
uniform sampler2D uTex;
const float PI = 3.14159265;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * n3(p); p = p * 2.03 + 1.7; a *= .5; } return v; }

// light streaming past in a tunnel: cells around the angle, along the depth (1/r)
vec3 streaks(float a, float r, float K, float speed, float seed){
  vec2 uv = vec2(a * K, 0.55 / r + uTime * speed + seed);
  vec2 id = floor(uv), f = fract(uv);
  float rnd = h1(id + seed * 7.);
  float on = step(0.55, rnd);
  float w = pow(clamp(1. - abs(f.x - .5) * 2., 0., 1.), 10.);
  float len = mix(0.035, 0.9, uWarp);
  float head = fract(rnd * 17.3) * (1. - len);
  float d = f.y - head;
  float seg = smoothstep(0., .015, d) * smoothstep(len, len * .1, d);
  vec3 col = rnd > .93 ? vec3(1., .82, .52) : rnd > .8 ? vec3(.55, .85, 1.) : rnd > .68 ? vec3(1.,.95,1.) : vec3(.72, .52, 1.);
  return col * on * w * seg * (1.4 + rnd);
}

void main(){
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float r = length(p);
  float ang = atan(p.y, p.x);
  vec3 col = vec3(0.);

  // the deep cosmos: blue nebula like a night sky in space
  vec3 q = vec3(p * 1.6, uTime * .02);
  float neb = fbm3(q + vec3(0., 0., 3.));
  float neb2 = fbm3(q * 2.3 + 5.);
  col += uStars * (vec3(.01, .05, .12) + vec3(.05, .28, .45) * pow(neb, 2.2) * 1.4 + vec3(.25, .12, .45) * pow(neb2, 3.) * .6);

  // starfield: several layers of tiny points drifting outward as we fall
  for (int L = 0; L < 3; L++){
    float fl = float(L);
    float z = fract(uTime * (.03 + fl * .02) * uSpeed + fl * .37);
    vec2 sp = p * (2.2 + fl * 1.3) / (0.6 + z * 0.8);
    vec2 cell = floor(sp * 60.), fc = fract(sp * 60.) - .5;
    float rnd = h1(cell + fl * 31.);
    float star = step(.985, rnd) * smoothstep(.32, 0., length(fc + (vec2(h1(cell + 3.), h1(cell + 9.)) - .5) * .5));
    float tw = .55 + .45 * sin(uTime * (2. + rnd * 4.) + rnd * 40.);
    col += uStars * star * tw * mix(vec3(.75, .88, 1.), vec3(1., .9, .7), step(.995, rnd)) * (1.1 - z * .5);
  }

  // the portal: swirling walls of violet and blue light with gold veins, light streaming past
  if (uTunnel > 0.001){
    float swirl = uSpin * (uTime * .22 + .16 / max(r, .02));
    float a = fract((ang + swirl) / (2. * PI));
    float depth = .4 / max(r, .02) + uTime * uSpeed * .6;
    float wall = fbm3(vec3(cos(a * 2. * PI) * 1.4, sin(a * 2. * PI) * 1.4, depth));
    float wall2 = fbm3(vec3(cos(a * 2. * PI) * 3., sin(a * 2. * PI) * 3., depth * 2.2 + 4.));
    float ringMask = smoothstep(.05, .35, r);
    vec3 wc = mix(vec3(.25, .1, .65), vec3(.15, .35, .95), wall) * pow(wall, 1.5) * 1.6;
    wc += vec3(1., .7, .35) * pow(wall2, 5.) * 2.6;           // gold veins
    wc += vec3(.6, .45, 1.) * pow(wall2, 3.) * .6;
    vec3 st = streaks(a, r, 90., uSpeed, 0.) + streaks(a, r, 180., uSpeed * 1.3, 3.1) + streaks(a, r, 360., uSpeed * 1.6, 7.7) * .8;
    st *= smoothstep(.02, .18, r);
    col = mix(col, col * .25, uTunnel * .8);
    col += uTunnel * (wc * ringMask * (.5 + .5 * smoothstep(1.2, .3, r)) + st);
    // the light at the heart of it
    col += uTunnel * vec3(1., .86, .7) * exp(-r * 7.) * .9;
    col += uTunnel * vec3(.6, .45, 1.) * exp(-r * 2.4) * .35;
  }
  // stars streaking past as the light slows (the "pixel" stars of the cosmos)
  if (uWarp > .001 && uTunnel < .999){
    float a = fract(ang / (2. * PI));
    vec3 st = streaks(a, r, 240., uSpeed, 11.) + streaks(a, r, 480., uSpeed * 1.3, 21.);
    col += (1. - uTunnel) * st * smoothstep(.02, .2, r) * .9;
  }
  col += vec3(1., .95, .9) * uCore * exp(-r * r * 3.);

  // the Earth
  if (uEarth > 0.001){
    vec3 rd = normalize(vec3(p, -1.5));
    vec3 oc = vec3(0., 0., uDist);              // camera at the origin, the Earth at z = -uDist
    float b = dot(rd, oc);
    float c = dot(oc, oc) - 1.;
    float disc = b * b - c;
    float miss = sqrt(max(dot(oc, oc) - b * b, 0.));   // closest approach of the ray
    vec3 L = normalize(vec3(-.55, .35, .75));
    vec3 e = vec3(0.);
    float cover = 0.;
    if (disc > 0.){
      float t = -b - sqrt(disc);
      vec3 pos = rd * t;
      vec3 n = normalize(pos + oc);           // + oc: from the centre (0,0,-uDist)
      // turn the view so that (uLat, uLon) faces us
      float cl = cos(uLat), sl = sin(uLat);
      float y2 = n.y * cl + n.z * sl;
      float z2 = -n.y * sl + n.z * cl;
      float lat = asin(clamp(y2, -1., 1.));
      float lon = uLon + atan(n.x, z2);
      vec2 uv = vec2(fract((lon + PI) / (2. * PI)), .5 - lat / PI);
      vec3 tex = uHaveTex > .5 ? texture2D(uTex, uv).rgb : vec3(.1, .3, .7);
      tex = pow(tex, vec3(.95));
      float ocean = smoothstep(.02, .12, tex.b - max(tex.r, tex.g));
      tex = mix(tex, tex * vec3(.75, 1.05, 1.45), ocean * .7);     // deep vivid blue seas
      tex = mix(tex, tex * vec3(.95, 1.15, .85), (1. - ocean) * .35); // lush green land
      float diff = smoothstep(-.25, .65, dot(n, L));
      vec3 lit = tex * (.08 + 1.25 * diff);
      vec3 h = normalize(L + vec3(0., 0., 1.));
      lit += vec3(.8, .9, 1.) * pow(max(dot(n, h), 0.), 60.) * ocean * .45 * diff;
      // clouds that belong to the globe
      vec3 w = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
      float cn = fbm3(w * 3.2 + vec3(uTime * .01, 0., 0.));
      float cn2 = fbm3(w * 9. + 2.);
      float cloud = smoothstep(.5 - uCloud * .35, .8 - uCloud * .3, cn * .75 + cn2 * .35);
      lit = mix(lit, vec3(1.) * (.25 + .95 * diff), cloud * (.75 + uCloud * .25));
      // the thin blue air at the edge
      float fres = pow(1. - max(n.z, 0.), 3.);
      lit += vec3(.35, .75, 1.) * fres * (.6 + .6 * diff);
      e = lit;
      cover = 1.;
    }
    // the cyan glow around the planet
    float glow = exp(-max(miss - 1., 0.) * 7. / max(uDist * .35, .4)) * (1. - cover);
    e += vec3(.25, .7, 1.) * glow * .9 + vec3(.6, .9, 1.) * glow * glow * .4;
    col = mix(col, e, cover * uEarth) + (1. - cover) * e * uEarth;
  }

  // a touch of filmic tone
  col = col / (1. + col * .35);
  col = pow(col, vec3(.95));
  gl_FragColor = vec4(col, 1.);
}`;

type GL = {
  gl: WebGLRenderingContext;
  u: Record<string, WebGLUniformLocation | null>;
  canvas: HTMLCanvasElement;
  dpr: number;
};

function makeGL(canvas: HTMLCanvasElement): GL | null {
  const gl = (canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) as WebGLRenderingContext | null);
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const names = ['uRes', 'uTime', 'uSpeed', 'uWarp', 'uTunnel', 'uStars', 'uEarth', 'uDist', 'uLat', 'uLon', 'uCloud', 'uCore', 'uSpin', 'uHaveTex', 'uTex'];
  const u: GL['u'] = {};
  for (const n of names) u[n] = gl.getUniformLocation(prog, n);
  const dpr = Math.min(window.devicePixelRatio || 1, small() ? 1 : 1.25);
  const g = { gl, u, canvas, dpr };
  sizeGL(g);
  gl.uniform1f(u.uHaveTex, 0);
  return g;
}

function sizeGL(g: GL) {
  const w = Math.round(window.innerWidth * g.dpr), h = Math.round(window.innerHeight * g.dpr);
  if (g.canvas.width !== w || g.canvas.height !== h) {
    g.canvas.width = w;
    g.canvas.height = h;
  }
  g.gl.viewport(0, 0, w, h);
  g.gl.uniform2f(g.u.uRes, w, h);
}

function earthTexture(g: GL, im: HTMLImageElement) {
  const { gl } = g;
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.uniform1i(g.u.uTex, 0);
  gl.uniform1f(g.u.uHaveTex, 1);
}

/* ---------- The voyage ---------- */
let busy = false;
const SKIP = { en: 'Skip', es: 'Saltar' };

async function voyage(link: HTMLAnchorElement) {
  busy = true;
  const lang = (document.documentElement.lang === 'es' ? 'es' : 'en') as 'en' | 'es';
  (window as any).svLenis?.stop();
  document.documentElement.classList.add('is-voyaging');
  const img = link.querySelector<HTMLImageElement>('img');
  const src = img ? img.currentSrc || img.src : link.dataset.voyageImg || '';
  const frame = link.querySelector<HTMLElement>('.verse__glass, .hub-panel__frame') || link;
  const r0 = frame.getBoundingClientRect();
  link.closest('.hub-slot, .verse__slot')?.classList.add('is-chosen');

  // the layer lives on <html>, outside <body>, so the page can change beneath it
  const el = document.createElement('div');
  el.className = 'voy';
  el.setAttribute('role', 'presentation');
  el.innerHTML =
    '<canvas class="voy__gl"></canvas>' +
    `<div class="voy__card">${src ? `<img alt="" src="${src}">` : ''}<span class="voy__rim"></span></div>` +
    `<div class="voy__film"><video class="voy__video" muted playsinline preload="auto" poster="${FILM.poster}"><source src="${small() ? FILM.sm : FILM.lg}" type="video/mp4"></video><i class="voy__mist voy__mist--a"></i><i class="voy__mist voy__mist--b"></i><i class="voy__shade"></i></div>` +
    '<div class="voy__clouds"><i class="voy__cl voy__cl--1"></i><i class="voy__cl voy__cl--2"></i><i class="voy__cl voy__cl--3"></i><i class="voy__cl voy__cl--4"></i><i class="voy__white"></i></div>' +
    `<button type="button" class="voy__skip">${SKIP[lang]} <span aria-hidden="true">→</span></button>`;
  document.documentElement.appendChild(el);
  const card = el.querySelector<HTMLElement>('.voy__card')!;
  const film = el.querySelector<HTMLElement>('.voy__film')!;
  const video = el.querySelector<HTMLVideoElement>('.voy__video')!;
  const clouds = el.querySelector<HTMLElement>('.voy__clouds')!;
  const cls = [...el.querySelectorAll<HTMLElement>('.voy__cl')];
  const white = el.querySelector<HTMLElement>('.voy__white')!;
  const skipBtn = el.querySelector<HTMLButtonElement>('.voy__skip')!;
  const glc = el.querySelector<HTMLCanvasElement>('.voy__gl')!;
  const g = makeGL(glc);
  loadEarth().then((im) => im && g && earthTexture(g, im));
  video.load();

  // where the card sits in the heart of the portal
  const W = window.innerWidth, H = window.innerHeight;
  const tw = Math.min(W * (W < 700 ? 0.62 : 0.3), 440);
  const th = tw * 0.72;
  const from = r0.width ? { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2, w: r0.width, h: r0.height } : { x: W / 2, y: H / 2, w: tw, h: th };

  let t0 = performance.now();
  let navigated = false;
  let skipped = false;
  let filmStarted = false;
  const go = () => {
    if (navigated) return;
    navigated = true;
    store.set(KEY, JSON.stringify({ at: Date.now() }));
    // the page changes silently beneath the voyage: no golden page-change bloom on top of it
    const d = document as any;
    const original = d.startViewTransition;
    if (original) {
      d.startViewTransition = (cb: () => Promise<void> | void) => {
        const done = Promise.resolve().then(cb);
        const after = done.then(() => {});
        return { updateCallbackDone: after, ready: after, finished: after, skipTransition() {}, types: new Set() };
      };
    }
    const restore = () => original && (d.startViewTransition = original);
    navigate(link.href)
      .then(restore, () => {
        restore();
        location.href = link.href;
      });
  };
  const skip = () => {
    if (skipped) return;
    skipped = true;
    go();
  };
  skipBtn.addEventListener('click', skip);
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && skip();
  window.addEventListener('keydown', onKey);
  const onResize = () => g && sizeGL(g);
  window.addEventListener('resize', onResize);
  requestAnimationFrame(() => el.classList.add('is-on'));

  await new Promise<void>((done) => {
    const frameFn = (now: number) => {
      const t = (now - t0) / 1000;
      if (skipped || t >= T.welcome) return done();
      if (t > T.nav) go();

      // 1–2. the card flies into the heart of the portal and is slowly drawn in
      const fly = easeOut(clamp(t / T.cardIn));
      const into = smooth(T.cardIn, T.absorb, t);
      const cx = mix(from.x, W / 2, fly), cy = mix(from.y, H / 2, fly);
      const cw = mix(from.w, tw, fly), ch = mix(from.h, th, fly);
      const sc = mix(1, 0.06, Math.pow(into, 1.6));
      const tilt = mix(0, 1, fly) * (1 - into);
      card.style.cssText =
        `left:${cx - cw / 2}px;top:${cy - ch / 2}px;width:${cw}px;height:${ch}px;` +
        `transform:perspective(900px) rotateX(${(tilt * 10).toFixed(2)}deg) rotateY(${(-tilt * 14 + Math.sin(t * 1.3) * 3 * tilt).toFixed(2)}deg) rotateZ(${(Math.sin(t * 0.9) * 2 * tilt).toFixed(2)}deg) scale(${sc.toFixed(4)});` +
        `opacity:${(1 - smooth(T.absorb - 0.8, T.absorb, t)).toFixed(3)};--glow:${(0.6 + 0.4 * Math.sin(t * 3)).toFixed(3)};filter:brightness(${(1 + into * 0.8).toFixed(3)})`;

      // 3–4. the portal, then the stars, then the Earth
      if (g) {
        const { gl, u } = g;
        const portal = smooth(0, 0.5, t) * (1 - smooth(T.absorb - 0.4, T.absorb + 1.8, t));
        const warp = smooth(0, 0.6, t) * (1 - smooth(T.absorb, T.cosmos, t) * 0.97);
        const speed = mix(0.35, 1.6, smooth(0.2, 3, t)) * mix(1, 0.05, smooth(T.absorb, T.cosmos + 1, t));
        const stars = smooth(T.absorb - 1, T.absorb + 2, t) * (1 - smooth(T.earthEnd - 1, T.earthEnd + 0.5, t));
        const core = smooth(T.absorb - 1.2, T.absorb - 0.2, t) * (1 - smooth(T.absorb, T.absorb + 1.4, t)) * 0.55;
        const earth = smooth(T.earthIn, T.earthIn + 2, t);
        const ek = easeIO(smooth(T.earthIn, T.earthEnd, t));
        const dist = mix(14, 1.2, Math.pow(ek, 0.55));
        const turn = easeIO(smooth(T.earthIn, T.earthEnd - 1.5, t));
        // Iquitos, on the Amazon in Peru: 3.75° S, 73.25° W
        const lat = mix(14, -3.75, turn) * Math.PI / 180;
        const lon = mix(-45, -73.25, turn) * Math.PI / 180;
        gl.uniform1f(u.uTime, t);
        gl.uniform1f(u.uSpeed, speed);
        gl.uniform1f(u.uWarp, warp);
        gl.uniform1f(u.uTunnel, portal);
        gl.uniform1f(u.uStars, Math.max(stars, 0.25 * portal));
        gl.uniform1f(u.uCore, core);
        gl.uniform1f(u.uSpin, 1);
        gl.uniform1f(u.uEarth, earth);
        gl.uniform1f(u.uDist, dist);
        gl.uniform1f(u.uLat, lat);
        gl.uniform1f(u.uLon, lon);
        gl.uniform1f(u.uCloud, smooth(T.earthEnd - 3.2, T.earthEnd - 0.8, t));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // 5. down through the clouds
      const cIn = smooth(T.earthEnd - 2.2, T.earthEnd - 1, t);
      const cOut = smooth(T.aerialIn, T.cloudEnd, t);
      clouds.style.opacity = String(cIn * (1 - cOut));
      const fall = smooth(T.earthEnd - 2.2, T.cloudEnd, t);
      cls.forEach((c, i) => {
        // each layer rushes up towards us and past
        const ph = clamp(fall * 1.7 - i * 0.22);
        c.style.transform = `scale(${(0.9 + ph * (2.6 + i * 0.8)).toFixed(3)}) rotate(${((i % 2 ? 1 : -1) * ph * 10).toFixed(2)}deg)`;
        c.style.opacity = String(clamp(ph * 4) * (1 - smooth(0.62, 0.95, ph)));
      });
      white.style.opacity = String(0.85 * smooth(T.earthEnd - 0.4, T.earthEnd + 0.3, t) * (1 - smooth(T.earthEnd + 0.4, T.earthEnd + 1.3, t)));

      // 6. the river from the air
      if (!filmStarted && t > T.aerialIn - 1.2) {
        filmStarted = true;
        video.currentTime = 0;
        video.play().catch(() => {});
      }
      const fa = smooth(T.aerialIn - 0.6, T.aerialIn + 1, t);
      film.style.opacity = String(fa);
      const ft = clamp((t - T.aerialIn) / (T.welcome - T.aerialIn));
      film.style.setProperty('--push', String(1.18 - 0.14 * easeOut(ft)));
      film.style.setProperty('--sink', String(ft));

      skipBtn.classList.toggle('is-shown', t > 0.8);
      requestAnimationFrame(frameFn);
    };
    requestAnimationFrame(frameFn);
  });

  // 7. Welcome to the Amazon, over the river
  window.removeEventListener('keydown', onKey);
  skipBtn.remove();
  go();
  card.style.opacity = '0';
  clouds.style.opacity = '0';
  if (skipped) {
    // straight to the river and the welcome
    film.style.opacity = '1';
    film.style.setProperty('--push', '1.06');
    if (!filmStarted) video.play().catch(() => {});
  }
  store.set(WELCOMED, '1');
  store.del(KEY);
  await welcome(el);
  document.documentElement.classList.add('voy-reveal');
  await tween(1100, (k) => (el.style.opacity = String(1 - easeIO(k))));
  window.removeEventListener('resize', onResize);
  video.pause();
  el.remove();
  const lose = g?.gl.getExtension('WEBGL_lose_context');
  lose?.loseContext();
  document.documentElement.classList.remove('is-voyaging');
  setTimeout(() => document.documentElement.classList.remove('voy-reveal'), 1200);
  (window as any).svLenis?.start();
  busy = false;
}

/* ---------- Welcome to the Amazon ---------- */
const WELCOME = {
  en: { t: 'Welcome to the Amazon', s: 'Your journey continues…' },
  es: { t: 'Bienvenido a la Amazonía', s: 'Tu viaje continúa…' },
};

function lotus() {
  return `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
    <path d="M60 10 C 50 28, 50 46, 60 62 C 70 46, 70 28, 60 10 Z"/>
    <path d="M60 62 C 44 54, 36 38, 38 22 C 50 30, 58 44, 60 62 Z"/>
    <path d="M60 62 C 76 54, 84 38, 82 22 C 70 30, 62 44, 60 62 Z"/>
    <path d="M60 62 C 40 62, 24 52, 18 38 C 34 38, 50 48, 60 62 Z"/>
    <path d="M60 62 C 80 62, 96 52, 102 38 C 86 38, 70 48, 60 62 Z"/>
    <path d="M30 68 C 46 74, 74 74, 90 68"/>
  </svg>`;
}

async function welcome(host: HTMLElement) {
  const lang = (document.documentElement.lang === 'es' ? 'es' : 'en') as 'en' | 'es';
  const w = WELCOME[lang];
  const el = document.createElement('div');
  el.className = 'welcome';
  el.innerHTML = `<div class="welcome__inner"><span class="welcome__lotus">${lotus()}</span><p class="welcome__title" data-w>${w.t}</p><p class="welcome__sub" data-w>${w.s}</p><span class="welcome__orn"><i></i><b></b><i></i></span></div><canvas class="welcome__spark"></canvas>`;
  host.appendChild(el);
  await document.fonts?.ready;
  requestAnimationFrame(() => el.classList.add('is-in'));

  let skip = false;
  const doSkip = () => (skip = true);
  window.addEventListener('pointerdown', doSkip, { once: true });
  window.addEventListener('keydown', doSkip, { once: true });
  window.addEventListener('wheel', doSkip, { once: true, passive: true });
  await tween(reduced() ? 1800 : 2600, () => {}, () => skip);
  window.removeEventListener('pointerdown', doSkip);
  window.removeEventListener('keydown', doSkip);
  window.removeEventListener('wheel', doSkip);

  if (reduced()) {
    el.classList.remove('is-in');
    await tween(600, () => {});
    el.remove();
    return;
  }
  await dissolve(el);
  el.remove();
}

/** The words break into golden sparkles that drift up and fade. */
async function dissolve(el: HTMLElement) {
  const canvas = el.querySelector<HTMLCanvasElement>('.welcome__spark')!;
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  // draw the words onto a scratch canvas exactly where they sit, then sample their pixels
  const scratch = document.createElement('canvas');
  scratch.width = W;
  scratch.height = H;
  const sc = scratch.getContext('2d', { willReadFrequently: true })!;
  sc.textAlign = 'center';
  sc.textBaseline = 'middle';
  sc.fillStyle = '#fff';
  el.querySelectorAll<HTMLElement>('[data-w]').forEach((t) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    sc.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    sc.fillText(t.textContent || '', r.left + r.width / 2, r.top + r.height / 2);
  });
  const lr = el.querySelector('.welcome__lotus')!.getBoundingClientRect();
  sc.strokeStyle = '#fff';
  sc.lineWidth = 2;
  sc.strokeRect(lr.left + lr.width * 0.35, lr.top + lr.height * 0.2, lr.width * 0.3, lr.height * 0.6);
  const data = sc.getImageData(0, 0, W, H).data;
  const parts: { x: number; y: number; vx: number; vy: number; s: number; c: number; d: number }[] = [];
  const step = W < 700 ? 3 : 4;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 120) {
        parts.push({ x, y, vx: (Math.random() - 0.5) * 1.4, vy: -0.4 - Math.random() * 1.6, s: 0.8 + Math.random() * 1.8, c: Math.random(), d: Math.random() * 0.35 });
      }
    }
  }
  el.classList.add('is-breaking');
  await tween(1700, (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const k = clamp((t - p.d) / (1 - p.d));
      if (k <= 0) {
        ctx.fillStyle = 'rgba(255,240,205,0.9)';
        ctx.fillRect(p.x, p.y, 1.4, 1.4);
        continue;
      }
      const e = k * k;
      const x = p.x + p.vx * e * 90, y = p.y + p.vy * e * 90 - Math.sin(k * 6 + p.c * 6) * 4;
      const a = (1 - k) * (0.5 + 0.5 * Math.sin(k * 20 + p.c * 10));
      ctx.fillStyle = p.c < 0.7 ? `rgba(255,226,160,${a})` : `rgba(230,245,255,${a})`;
      const s = p.s * (1 + k);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.globalCompositeOperation = 'source-over';
  });
}

/** A layer for the welcome alone (reduced motion, or a page change without a voyage). */
async function welcomeOnly() {
  const el = document.createElement('div');
  el.className = 'voy voy--quiet is-on';
  el.innerHTML = `<div class="voy__film" style="opacity:1"><img class="voy__video" alt="" src="${FILM.poster}"><i class="voy__shade"></i></div>`;
  document.documentElement.appendChild(el);
  await welcome(el);
  await tween(700, (k) => (el.style.opacity = String(1 - easeIO(k))));
  el.remove();
}

document.addEventListener(
  'click',
  (e) => {
    const link = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[data-voyage]');
    if (!link || busy) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const verse = link.closest<HTMLElement>('[data-verse]');
    if (verse?.dataset.dragged === '1') {
      // the click that ends a drag of the galaxy: not a choice
      e.preventDefault();
      e.stopPropagation();
      delete verse.dataset.dragged;
      return;
    }
    if (reduced()) {
      // ordinary page change; the welcome fades in on arrival
      store.set(KEY, JSON.stringify({ at: Date.now() }));
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    voyage(link);
  },
  true,
);

// arrival without a running voyage: after a reduced-motion card click, a full reload,
// or the first page change of a visit that did not come through a card
document.addEventListener('astro:after-swap', () => {
  if (busy) {
    document.documentElement.classList.add('is-voyaging');
    return;
  }
  const raw = store.get(KEY);
  store.del(KEY);
  const home = !location.pathname.replace(/^\/es/, '').replace(/\/$/, '');
  if (home) return;
  let fresh = false;
  try { fresh = !!raw && Date.now() - JSON.parse(raw).at < 10000; } catch {}
  if (fresh || !store.get(WELCOMED)) {
    store.set(WELCOMED, '1');
    welcomeOnly();
  }
});

document.addEventListener('astro:page-load', () => {
  if (!busy) document.documentElement.classList.remove('is-voyaging');
  if (document.querySelector('a[data-voyage]')) {
    const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 400));
    idle(() => loadEarth());
  }
});
