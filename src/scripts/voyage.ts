/**
 * The voyage: from the hub's galaxy into the Amazon (owner brief, 2026-12-11).
 *
 * Leaving (on the hub), for any a[data-voyage]:
 *   1. the chosen card comes forward, glowing;
 *   2. its photograph expands until it fills the screen;
 *   3. the galaxy swirls around the visitor and the stars stretch into streaks of light,
 *      the photograph shrinking into the heart of the tunnel.
 * Arriving (on the new page, rebuilt from sessionStorage):
 *   4. the tunnel slows and opens onto a new Earth that rushes up and turns to Peru;
 *   5. through a veil of cloud we emerge above the Amazon River at golden hour, and descend;
 *   6. the first time per visit: "Welcome to the Amazon", which breaks into sparkles;
 *   7. the page fades into view.
 * The welcome also plays on the first page change of a visit that did not come through a card.
 * Reduced motion: no voyage; the welcome is a short, still fade.
 */
import { navigate } from 'astro:transitions/client';
import { drawSpace, loadLand, setClouds, type Stage } from './earthdive';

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
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: (k: string) => { try { sessionStorage.removeItem(k); } catch {} },
};

let busy = false;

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

/* ---------- The overlay ---------- */
type Voy = {
  el: HTMLElement;
  fx: HTMLCanvasElement;
  fctx: CanvasRenderingContext2D;
  win: HTMLElement;
  aerial: HTMLElement;
  ground: HTMLCanvasElement;
  earth: Stage;
  w: number;
  h: number;
};

function buildVoy(src: string): Voy {
  const el = document.createElement('div');
  el.className = 'voy';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="voy__veil"></div>' +
    '<div class="voy__aerial"><div class="voy__plane"><canvas class="voy__ground"></canvas></div><div class="voy__sky"></div><div class="voy__haze"></div><i class="voy__mist voy__mist--a"></i><i class="voy__mist voy__mist--b"></i></div>' +
    `<div class="voy__win">${src ? `<img alt="" src="${src}">` : ''}<span class="voy__edge"></span></div>` +
    '<canvas class="voy__earth"></canvas>' +
    '<canvas class="voy__fx"></canvas>' +
    '<div class="dive__clouds voy__clouds"><i class="dive__cloud dive__cloud--a"></i><i class="dive__cloud dive__cloud--b"></i><i class="dive__cloud dive__cloud--c"></i><i class="dive__haze"></i></div>';
  document.body.appendChild(el);
  const w = window.innerWidth, h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const fx = el.querySelector<HTMLCanvasElement>('.voy__fx')!;
  fx.width = w * dpr;
  fx.height = h * dpr;
  const fctx = fx.getContext('2d')!;
  fctx.scale(dpr, dpr);
  const ec = el.querySelector<HTMLCanvasElement>('.voy__earth')!;
  ec.width = w * dpr;
  ec.height = h * dpr;
  const ectx = ec.getContext('2d')!;
  ectx.scale(dpr, dpr);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const earth: Stage = {
    el,
    ctx: ectx,
    w,
    h,
    clouds: el.querySelector<HTMLElement>('.voy__clouds')!,
    stars: Array.from({ length: 220 }, () => ({ a: rnd() * TAU, d: 0.02 + rnd() * 0.75, s: 0.4 + rnd() * 1.2, b: 0.3 + rnd() * 0.7 })),
  };
  return {
    el,
    fx,
    fctx,
    win: el.querySelector<HTMLElement>('.voy__win')!,
    aerial: el.querySelector<HTMLElement>('.voy__aerial')!,
    ground: el.querySelector<HTMLCanvasElement>('.voy__ground')!,
    earth,
    w,
    h,
  };
}

/* ---------- The tunnel: galaxy swirl + streaks of light ---------- */
type P = { a: number; r: number; s: number; c: number; l: number };
let tunnel: P[] = [];
function tunnelParticles() {
  if (tunnel.length) return tunnel;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  tunnel = Array.from({ length: 700 }, () => ({ a: rnd() * TAU, r: Math.pow(rnd(), 0.7), s: 0.5 + rnd() * 1.8, c: rnd(), l: rnd() }));
  return tunnel;
}

/**
 * swirl: how fast the galaxy turns around us (0..1). streak: how far stars stretch (0..1).
 * open: radius of the bright opening at the centre (share of the screen). alpha: overall.
 */
function drawTunnel(v: Voy, t: number, swirl: number, streak: number, open: number, alpha: number) {
  const { fctx: ctx, w, h } = v;
  const cx = w / 2, cy = h / 2, far = Math.hypot(w, h) / 2;
  ctx.clearRect(0, 0, w, h);
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  // deep violet space
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, far);
  bg.addColorStop(0, `rgba(60,30,120,${0.5 * swirl})`);
  bg.addColorStop(0.5, `rgba(20,12,55,${0.85 * swirl})`);
  bg.addColorStop(1, `rgba(4,4,16,${0.95 * swirl})`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  // rings of the vortex
  for (let k = 0; k < 7; k++) {
    const rr = far * (0.18 + k * 0.13) * (1 + (t * 0.6 * swirl) % 0.13);
    ctx.strokeStyle = k % 2 ? `rgba(170,120,255,${0.16 * swirl})` : `rgba(255,200,140,${0.12 * swirl})`;
    ctx.lineWidth = 2 + k * 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rr, rr * 0.92, t * swirl * (k % 2 ? 0.6 : -0.4), 0, TAU);
    ctx.stroke();
  }
  // particles: spiralling inwards in rings, stretching into streaks as we accelerate
  const P = tunnelParticles();
  for (const p of P) {
    const a = p.a + t * swirl * (1.6 - p.r) * 1.4;
    const r0 = (0.08 + p.r) * far;
    const len = streak * (40 + p.l * 220) * (0.3 + p.r);
    const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0;
    // streak points outwards, with a little curl from the swirl
    const a2 = a - 0.18 * swirl * (1 - streak * 0.6);
    const x1 = cx + Math.cos(a2) * (r0 + len), y1 = cy + Math.sin(a2) * (r0 + len);
    const col = p.c < 0.45 ? '190,150,255' : p.c < 0.75 ? '150,215,255' : '255,214,150';
    ctx.strokeStyle = `rgba(${col},${0.25 + 0.6 * (1 - p.r * 0.5)})`;
    ctx.lineWidth = p.s;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 + 0.01, y1 + 0.01);
    ctx.stroke();
  }
  // the bright opening at the heart of the tunnel
  if (open > 0) {
    const R = open * far;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, 'rgba(255,250,240,1)');
    g.addColorStop(0.35, 'rgba(255,230,200,0.85)');
    g.addColorStop(0.7, 'rgba(200,170,255,0.35)');
    g.addColorStop(1, 'rgba(160,120,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

/* ---------- The Amazon from the air (drawn once, then flown over with CSS 3D) ---------- */
let groundTex: HTMLCanvasElement | null = null;
function groundTexture() {
  if (groundTex) return groundTex;
  const S = 2048;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  let seed = 19;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#0a1c0f';
  g.fillRect(0, 0, S, S);
  // canopy: thousands of crowns, lit from the low sun (top of the texture = far away)
  const greens = ['#1c4424', '#24522a', '#2d5f2f', '#376b33', '#1a3d22', '#41763a', '#2a5a35'];
  for (let i = 0; i < 42000; i++) {
    const x = rnd() * S, y = rnd() * S, r = 1.6 + Math.pow(rnd(), 2.4) * 7;
    g.fillStyle = 'rgba(4,14,7,0.55)';
    g.beginPath();
    g.arc(x + r * 0.3, y + r * 0.35, r, 0, TAU);
    g.fill();
    g.fillStyle = greens[(rnd() * greens.length) | 0];
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.fillStyle = rnd() < 0.04 ? 'rgba(214,170,90,0.55)' : 'rgba(150,200,110,0.22)';
    g.beginPath();
    g.arc(x - r * 0.3, y - r * 0.35, r * 0.45, 0, TAU);
    g.fill();
  }
  // soften the crowns into one canopy
  g.filter = 'blur(1.2px)';
  g.drawImage(c, 0, 0);
  g.filter = 'none';
  // the river: a wide meander from the horizon to the foreground
  const pts: [number, number][] = [];
  for (let y = -60; y <= S + 60; y += 14) {
    const k = y / S;
    pts.push([S * 0.5 + Math.sin(k * 11) * 300 + Math.sin(k * 23 + 1) * 70 + Math.sin(k * 4 + 2) * 150, y]);
  }
  const path = () => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  g.lineCap = 'round';
  g.lineJoin = 'round';
  path();
  g.strokeStyle = '#6f5a3a';
  g.lineWidth = 70;
  g.stroke();
  path();
  const water = g.createLinearGradient(0, 0, 0, S);
  water.addColorStop(0, '#fbe0aa');
  water.addColorStop(0.45, '#f0bf8c');
  water.addColorStop(0.75, '#c98a78');
  water.addColorStop(1, '#6e5470');
  g.strokeStyle = water;
  g.lineWidth = 56;
  g.stroke();
  path();
  g.strokeStyle = 'rgba(255,236,196,0.45)';
  g.lineWidth = 6;
  g.stroke();
  // a couple of oxbow lakes
  for (const [x, y, rx, ry] of [[S * 0.2, S * 0.3, 70, 22], [S * 0.82, S * 0.62, 80, 26]] as const) {
    g.fillStyle = '#c9a08a';
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0.6, 0, TAU);
    g.fill();
  }
  // low mist over the forest
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 160;
    const m = g.createRadialGradient(x, y, 0, x, y, r);
    m.addColorStop(0, `rgba(240,236,225,${0.08 + rnd() * 0.12})`);
    m.addColorStop(1, 'rgba(240,236,225,0)');
    g.fillStyle = m;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  groundTex = c;
  return c;
}

function paintGround(v: Voy) {
  const tex = groundTexture();
  v.ground.width = tex.width;
  v.ground.height = tex.height;
  v.ground.getContext('2d')!.drawImage(tex, 0, 0);
}

/** progress 0 = high above the river, 1 = down among the trees */
function setAerial(v: Voy, k: number) {
  v.aerial.style.setProperty('--k', String(k));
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

/* ---------- Leaving the hub ---------- */
async function leave(link: HTMLAnchorElement) {
  busy = true;
  (window as any).svLenis?.stop();
  document.documentElement.classList.add('is-voyaging');
  loadLand();
  const frame = link.querySelector<HTMLElement>('.verse__glass, .hub-panel__frame') || link;
  const img = link.querySelector<HTMLImageElement>('img');
  const src = img ? img.currentSrc || img.src : link.dataset.voyageImg || '';
  const r = frame.getBoundingClientRect();
  link.closest('.hub-slot, .verse__slot')?.classList.add('is-chosen');

  const v = buildVoy(src);
  const { win, el } = v;
  const veil = el.querySelector<HTMLElement>('.voy__veil')!;
  const W = v.w, H = v.h;
  const start = { l: r.left, t: r.top, w: r.width || W * 0.2, h: r.height || H * 0.3 };
  if (!r.width) Object.assign(start, { l: W * 0.4, t: H * 0.35, w: W * 0.2, h: H * 0.3 });
  const set = (l: number, t: number, w: number, h: number, rad: number, sc: number, glow: number, bright: number) => {
    win.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px;border-radius:${rad}px;transform:scale(${sc});--glow:${glow};filter:brightness(${bright})`;
  };
  set(start.l, start.t, start.w, start.h, 10, 1, 0, 1);

  await tween(2600, (t) => {
    // 1. forward, glowing (0 → 0.18)
    const fwd = smooth(0, 0.18, t);
    // 2. expand to fill the screen (0.12 → 0.5)
    const ex = easeIO(smooth(0.12, 0.5, t));
    const l = start.l + (0 - start.l) * ex;
    const tp = start.t + (0 - start.t) * ex;
    const w = start.w + (W - start.w) * ex;
    const h = start.h + (H - start.h) * ex;
    // 3. the photograph falls into the heart of the tunnel (0.55 → 1)
    const dive = smooth(0.55, 1, t);
    const sc = (1 + fwd * 0.12 * (1 - ex)) * (1 - dive * 0.82);
    set(l, tp, w, h, 10 * (1 - ex) + dive * 18, sc, fwd * (1 - dive * 0.5), 1 + dive * 0.6);
    win.style.opacity = String(1 - smooth(0.88, 1, t));
    veil.style.opacity = String(smooth(0, 0.3, t) * 0.92);
    // the galaxy swirls up around us, stars stretch into light
    const sw = smooth(0.4, 0.75, t);
    drawTunnel(v, t * 2.6, sw, smooth(0.55, 1, t), smooth(0.82, 1, t) * 0.9, sw);
  });
  store.set(KEY, JSON.stringify({ at: Date.now() }));
  navigate(link.href).catch(() => (location.href = link.href));
}

/* ---------- Arriving ---------- */
async function arrive() {
  const raw = store.get(KEY);
  store.del(KEY);
  document.documentElement.classList.remove('is-voyaging');
  busy = false;
  const home = !location.pathname.replace(/^\/es/, '').replace(/\/$/, '');
  const firstVisit = !store.get(WELCOMED) && !home;
  let data: { at: number } | null = null;
  try { data = raw ? JSON.parse(raw) : null; } catch {}
  const fresh = data && Date.now() - data.at < 8000;

  if (!fresh) {
    if (firstVisit) {
      store.set(WELCOMED, '1');
      // a page change that did not come through a card: the welcome over the Amazon, briefly
      const v = buildVoy('');
      v.el.classList.add('voy--welcome-only');
      if (!reduced()) {
        paintGround(v);
        setAerial(v, 0.5);
        tween(5200, (t) => setAerial(v, 0.5 + t * 0.4));
      }
      v.el.querySelector<HTMLElement>('.voy__aerial')!.style.opacity = '1';
      await welcome(v.el);
      await fadeOut(v.el, 700);
    }
    return;
  }
  if (reduced()) return;

  const v = buildVoy('');
  v.el.classList.add('voy--arrive');
  const veil = v.el.querySelector<HTMLElement>('.voy__veil')!;
  veil.style.opacity = '0.92';
  paintGround(v);
  await Promise.race([loadLand(), new Promise((r) => setTimeout(r, 300))]);

  await tween(3600, (t) => {
    // 4. the tunnel slows and opens (0 → 0.25), a new Earth rushes up and turns to Peru (0.12 → 0.55)
    const sw = 1 - smooth(0.05, 0.3, t);
    drawTunnel(v, 6 + t * 3 * sw, sw, sw, 0.9 * (1 - smooth(0.05, 0.25, t)) + 0.1, sw);
    const ea = smooth(0.12, 0.62, t);
    const zoom = 0.12 * Math.pow(25, ea); // 0.12 → 3
    const earthOn = smooth(0.08, 0.2, t) * (1 - smooth(0.52, 0.62, t));
    drawSpace(v.earth, zoom, sw * 0.6, smooth(0.1, 0.5, t), earthOn);
    // 5. through the clouds (0.45 → 0.7), out above the river and descending (0.55 → 1)
    setClouds(v.earth, smooth(0.45, 0.56, t) * (1 - smooth(0.6, 0.74, t)), 0.8 + t * 1.6);
    const air = smooth(0.55, 0.66, t);
    v.aerial.style.opacity = String(air);
    setAerial(v, easeIO(smooth(0.55, 1, t)));
    veil.style.opacity = String(0.92 * (1 - air));
  });

  // 6. first card of the visit: Welcome to the Amazon
  if (!store.get(WELCOMED)) {
    store.set(WELCOMED, '1');
    tween(4600, (t) => setAerial(v, 1 + t * 0.25));
    await welcome(v.el);
  }
  // 7. the page fades in beneath
  document.documentElement.classList.add('voy-reveal');
  await fadeOut(v.el, 1100);
  setTimeout(() => document.documentElement.classList.remove('voy-reveal'), 1200);
}

async function fadeOut(el: HTMLElement, ms: number) {
  await tween(ms, (t) => (el.style.opacity = String(1 - easeIO(t))));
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
    if (reduced()) return; // ordinary navigation; the welcome still plays on arrival
    e.preventDefault();
    e.stopPropagation();
    leave(link);
  },
  true,
);

document.addEventListener('astro:after-swap', arrive);
document.addEventListener('astro:page-load', () => {
  if (!store.get(KEY)) {
    document.documentElement.classList.remove('is-voyaging');
    busy = false;
  }
  if (document.querySelector('a[data-voyage]')) {
    const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 300));
    idle(() => {
      loadLand();
      groundTexture();
    });
  }
});
