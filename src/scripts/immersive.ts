/**
 * Immersive home opening.
 *
 * One pinned stage, driven by scroll progress p (0 → 1):
 *   intro  (time)       scattered light gathers into a golden vortex around the glass emblem
 *   0.00 – 0.16         the camera dives through the emblem; the vortex dissolves into a forest of light
 *   0.14 – 0.36         headline floats in the forest
 *   0.30 – 0.42         the fireflies twist into the vine (a double helix) and the glass cards fly in
 *   0.42 – 0.90         the cards orbit the vine, one chapter at a time
 *   0.90 – 1.00         closing invitation
 *
 * Particles are real 3D points projected onto a 2D canvas (no WebGL library needed).
 * Pointer movement tilts the camera and shifts each DOM layer by its own depth (parallax).
 * Reduced motion / no JS: the section stays a calm static page (see immersive.css).
 */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Math helpers ---------- */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** Deterministic pseudo-random so the scene is the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Palette (Golden Amazon tokens) ---------- */
const COLORS = {
  sun: [255, 240, 201],
  gold: [242, 214, 151],
  deep: [212, 162, 76],
  amber: [201, 130, 43],
  leaf: [163, 196, 128],
  moss: [120, 160, 96],
  blush: [238, 195, 198],
} as const;
type ColorKey = keyof typeof COLORS;
const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

function makeSprite(rgb: readonly number[]) {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  const [r, gg, b] = rgb;
  grad.addColorStop(0, `rgba(${Math.min(255, r + 30)},${Math.min(255, gg + 30)},${Math.min(255, b + 30)},1)`);
  grad.addColorStop(0.14, `rgba(${r},${gg},${b},0.7)`);
  grad.addColorStop(0.4, `rgba(${r},${gg},${b},0.16)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  return c;
}

/* ---------- Particles: each knows its place in every formation ---------- */
type P = {
  // scatter (intro start)
  sx: number; sy: number; sz: number;
  // vortex
  th: number; vr: number; vs: number; vz: number;
  // forest
  fx: number; fy: number; fz: number; rise: number; tree: boolean;
  // vine
  hu: number; strand: number; hr: number; leaf: boolean; la: number;
  size: number; tw: number;
  c0: number; c1: number; c2: number;
};

function buildParticles(n: number): P[] {
  const r = rng(7);
  const trees = Array.from({ length: 16 }, () => ({
    x: (r() - 0.5) * 9,
    z: -3.5 + r() * 5.2,
    h: 0.4 + r() * 1.5,
  }));
  const idx = (k: ColorKey) => COLOR_KEYS.indexOf(k);
  return Array.from({ length: n }, (_, i) => {
    // scatter: a wide sphere of light
    const u = r() * Math.PI * 2, v = Math.acos(2 * r() - 1), rad = 3 + r() * 4;
    // vortex: an eye-shaped ring of streaks around the emblem
    const band = r();
    const vr = 1 + Math.pow(r(), 2) * 0.6 + (band > 0.8 ? 0.35 : 0);
    // forest: fireflies + trunks and canopies of light
    const tree = r() < 0.48;
    let fx: number, fy: number, fz: number;
    if (tree) {
      const t = trees[Math.floor(r() * trees.length)];
      if (r() < 0.45) {
        fx = t.x + (r() - 0.5) * 0.08;
        fy = -2.4 + r() * (t.h + 2.4);
        fz = t.z + (r() - 0.5) * 0.08;
      } else {
        const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1), cr = 0.35 + r() * 0.65;
        fx = t.x + Math.sin(b) * Math.cos(a) * cr * 1.3;
        fy = t.h + Math.cos(b) * cr * 0.7;
        fz = t.z + Math.sin(b) * Math.sin(a) * cr;
      }
    } else {
      fx = (r() - 0.5) * 10;
      fy = (r() - 0.5) * 5;
      fz = -4 + r() * 6.5;
    }
    // vine: two strands twisting up the centre, with a halo of glints
    const leaf = r() < 0.32;
    const pick = r();
    return {
      sx: Math.sin(v) * Math.cos(u) * rad, sy: Math.cos(v) * rad * 0.7, sz: Math.sin(v) * Math.sin(u) * rad,
      th: r() * Math.PI * 2, vr, vs: (0.12 + r() * 0.35) * (vr < 1.2 ? 1.6 : 1), vz: (r() - 0.5) * 0.5,
      fx, fy, fz, rise: 0.03 + r() * 0.12, tree,
      hu: r() * 7 - 3.5, strand: i % 2, hr: leaf ? 0.45 + r() * 1.1 : 0.26 + (r() - 0.5) * 0.06, leaf, la: r() * Math.PI * 2,
      size: 0.6 + Math.pow(r(), 3) * 2.2, tw: r() * Math.PI * 2,
      c0: idx(pick < 0.55 ? 'gold' : pick < 0.8 ? 'sun' : pick < 0.93 ? 'deep' : 'amber'),
      c1: idx(tree ? (pick < 0.5 ? 'leaf' : pick < 0.8 ? 'moss' : 'gold') : pick < 0.6 ? 'gold' : pick < 0.85 ? 'leaf' : 'sun'),
      c2: idx(leaf ? (pick < 0.5 ? 'leaf' : pick < 0.8 ? 'gold' : 'blush') : pick < 0.6 ? 'gold' : pick < 0.9 ? 'sun' : 'amber'),
    };
  });
}

/* ---------- Scene ---------- */
let teardownFn: (() => void) | null = null;

function init() {
  const section = document.getElementById('immersive');
  if (!section || reduced) return;
  section.classList.add('im-live');

  const stage = section.querySelector<HTMLElement>('.im-stage')!;
  const canvas = section.querySelector<HTMLCanvasElement>('.im-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const glow = section.querySelector<HTMLElement>('.im-glow')!;
  const emblem = section.querySelector<HTMLElement>('.im-emblem')!;
  const enter = section.querySelector<HTMLElement>('.im-enter')!;
  const head = section.querySelector<HTMLElement>('.im-head')!;
  const orbit = section.querySelector<HTMLElement>('.im-orbit')!;
  const slots = [...section.querySelectorAll<HTMLElement>('.im-slot')];
  const index = section.querySelector<HTMLElement>('.im-index')!;
  const indexBtns = [...section.querySelectorAll<HTMLButtonElement>('[data-go]')];
  const finalEl = section.querySelector<HTMLElement>('.im-final')!;
  const rail = section.querySelector<HTMLElement>('.im-rail')!;
  const skip = section.querySelector<HTMLButtonElement>('[data-skip]')!;
  const finalLinks = [...finalEl.querySelectorAll<HTMLElement>('a')];
  const N = slots.length;

  const mobile = window.innerWidth < 768;
  const parts = buildParticles(mobile ? 750 : 1500);
  const sprites = COLOR_KEYS.map((k) => makeSprite(COLORS[k]));
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);

  const disc = section.querySelector<HTMLElement>('.im-disc')!;
  let w = 0, h = 0, raf = 0, running = false, discY = 0;
  let p = 0, pTarget = 0;
  let mx = 0, my = 0, mxs = 0, mys = 0;
  const t0 = performance.now();

  const resize = () => {
    const r = stage.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0d0a06';
    ctx.fillRect(0, 0, w, h);
    // Centre the vortex on the glass disc (which sits above the wordmark)
    const d = disc.getBoundingClientRect();
    discY = d.top + d.height / 2 - r.top - h / 2;
  };

  const readScroll = () => {
    const r = section.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    pTarget = span > 0 ? clamp(-r.top / span) : 0;
  };

  // Phase boundaries (scroll progress)
  const CARDS_A = 0.42, CARDS_B = 0.9;
  const progressForCard = (i: number) => CARDS_A + (i / (N - 1)) * (CARDS_B - CARDS_A);
  const scrollToP = (target: number, immediate = false) => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const y = top + target * (section.offsetHeight - window.innerHeight);
    const lenis = (window as any).svLenis;
    if (lenis) lenis.scrollTo(y, { immediate, duration: 2.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  };

  /* ----- frame ----- */
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    p += (pTarget - p) * 0.075;
    mxs += (mx - mxs) * 0.05;
    mys += (my - mys) * 0.05;

    // Formation weights
    const intro = easeOut(clamp((t - 0.2) / 3.2));
    const toForest = smooth(0.03, 0.17, p);
    const toVine = smooth(0.3, 0.43, p);
    const cardsP = clamp((p - CARDS_A) / (CARDS_B - CARDS_A));

    // Camera: dive in, then circle the vine
    const camZ = lerp(lerp(5.2, 2.6, smooth(0.0, 0.16, p)), 4.4, toVine);
    const yaw = mxs * 0.22 + Math.sin(t * 0.07) * 0.08 + toForest * (1 - toVine) * (p - 0.15) * 1.4;
    const pitch = mys * 0.12 + 0.04;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const focal = Math.min(w, h) * (mobile ? 0.95 : 0.78);
    const vineScroll = t * 0.12 + cardsP * 4.5;
    const dimAll = 1 - smooth(0.9, 0.98, p) * 0.7;

    // Motion trails: longer in the vortex, shorter later
    const trail = lerp(0.26, 0.5, toForest);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(13,10,6,${trail})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    const cx = w / 2, cyS = h / 2 + discY * (1 - toForest);
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      // vortex
      const th = q.th + t * q.vs;
      const vx = Math.cos(th) * q.vr * 1.45;
      const vy = Math.sin(th) * q.vr * 0.78;
      const vz = q.vz + Math.sin(th * 2) * 0.15;
      // forest (fireflies rise and wrap)
      let fy = q.fy;
      if (!q.tree) fy = ((q.fy + t * q.rise + 2.5) % 5) - 2.5;
      const sway = Math.sin(t * 0.5 + q.tw) * 0.06;
      // vine
      const hu = ((q.hu + vineScroll + 3.5) % 7 + 7) % 7 - 3.5;
      const ha = hu * 2.2 + q.strand * Math.PI + (q.leaf ? q.la : 0) + t * 0.15;
      const hx = Math.cos(ha) * q.hr;
      const hz = Math.sin(ha) * q.hr;

      // blend formations
      let x = lerp(q.sx, vx, intro), y = lerp(q.sy, vy, intro), z = lerp(q.sz, vz, intro);
      x = lerp(x, q.fx + sway, toForest); y = lerp(y, fy, toForest); z = lerp(z, q.fz, toForest);
      x = lerp(x, hx, toVine); y = lerp(y, hu, toVine); z = lerp(z, hz, toVine);

      // camera transform
      const rx = x * cy - z * sy;
      const rz0 = x * sy + z * cy;
      const ry = y * cp - rz0 * sp;
      const rz = y * sp + rz0 * cp;
      const depth = camZ - rz;
      if (depth < 0.15) continue;
      const s = focal / depth;
      const px = cx + rx * s;
      const py = cyS - ry * s;
      if (px < -40 || px > w + 40 || py < -40 || py > h + 40) continue;

      // fade with distance, and gently fade anything brushing past the lens
      const fog = clamp(1.25 - depth / 9) * clamp((depth - 0.4) / 1.4);
      const twinkle = 0.65 + Math.sin(t * 2 + q.tw) * 0.35;
      const strandDim = q.leaf ? 1 : lerp(1, 0.32, toVine);
      const a = fog * twinkle * (0.35 + intro * 0.65) * 0.42 * strandDim * dimAll * (1 + toForest * (1 - toVine) * 0.6);
      const size = Math.min(q.size * s * 0.022 * (1 + (1 - intro) * 0.5), 7);
      if (a < 0.02 || size < 0.3) continue;

      // colour cross-fade between formations
      const ca = toVine > 0 ? q.c1 : q.c0;
      const cb = toVine > 0 ? q.c2 : q.c1;
      const k = toVine > 0 ? toVine : toForest;
      const d = size * 6;
      if (k < 1) {
        ctx.globalAlpha = a * (1 - k);
        ctx.drawImage(sprites[ca], px - d / 2, py - d / 2, d, d);
      }
      if (k > 0) {
        ctx.globalAlpha = a * k;
        ctx.drawImage(sprites[cb], px - d / 2, py - d / 2, d, d);
      }
    }
    ctx.globalAlpha = 1;

    /* ----- DOM layers ----- */
    // Emblem: dive through it
    const dive = smooth(0.0, 0.12, p);
    emblem.style.opacity = String(1 - smooth(0.04, 0.11, p));
    emblem.style.transform = `translate3d(${mxs * 18}px, ${mys * 12}px, 0) scale(${1 + dive * 2.6})`;
    emblem.style.filter = dive > 0.01 ? `blur(${dive * 10}px)` : '';
    enter.style.opacity = p > 0.005 ? String(1 - smooth(0.005, 0.03, p)) : '';
    glow.style.setProperty('--glow', String(1 - toForest * 0.5 + toVine * 0.4));

    // Headline in the forest
    const hIn = smooth(0.13, 0.21, p), hOut = smooth(0.31, 0.37, p);
    head.style.opacity = String(hIn * (1 - hOut));
    head.style.transform = `translate3d(${-mxs * 14}px, ${(1 - hIn) * 40 - hOut * 60 + -mys * 8}px, 0) scale(${0.94 + hIn * 0.06 + hOut * 0.06})`;
    head.style.filter = hIn < 1 || hOut > 0 ? `blur(${(1 - hIn) * 8 + hOut * 10}px)` : '';

    // Cards orbiting the vine
    const cIn = smooth(0.33, 0.44, p), cOut = smooth(0.9, 0.95, p);
    orbit.style.opacity = String(cIn * (1 - cOut));
    orbit.style.transform = `translate3d(${mxs * -10}px, ${mys * -6}px, 0)`;
    const R = mobile ? w * 0.62 : Math.min(w * 0.36, 560);
    const step = (Math.PI * 2) / Math.max(N, 6);
    const pos = cardsP * (N - 1);
    const active = Math.round(pos);
    const dy = h * (mobile ? 0.3 : 0.24);
    const live = cIn > 0.6 && cOut < 0.4;
    slots.forEach((el, i) => {
      const rel = i - pos;
      const a = rel * step + mxs * 0.12;
      const fly = (1 - cIn) * (1 + i * 0.25);
      const x = Math.sin(a) * R;
      const z = (Math.cos(a) - 1) * R - fly * 1600;
      const y = rel * dy + Math.sin(t * 0.8 + i * 1.7) * 9;
      const facing = Math.cos(a);
      const op = clamp(facing * 1.4 + 0.25) * clamp(1.6 - Math.abs(rel) * 0.5);
      const rotY = (a * 180) / Math.PI;
      const rotZ = Math.sin(t * 0.6 + i) * 1.2;
      el.style.transform = `perspective(1400px) translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotY}deg) rotateX(${-mys * 4}deg) rotateZ(${rotZ}deg)`;
      el.style.opacity = String(op);
      el.style.zIndex = String(1000 + Math.round(z));
      el.style.filter = Math.abs(rel) > 0.55 ? `blur(${Math.min(6, (Math.abs(rel) - 0.5) * 4)}px)` : '';
      const isFront = live && i === active;
      el.classList.toggle('is-live', isFront);
    });

    // Chapter index
    index.style.opacity = String(cIn * (1 - cOut));
    index.style.pointerEvents = live ? 'auto' : 'none';
    indexBtns.forEach((b, i) => b.setAttribute('aria-current', String(live && i === active)));

    // Final invitation
    const fIn = smooth(0.92, 0.985, p);
    finalEl.style.opacity = String(fIn);
    finalEl.style.transform = `translate3d(0, ${(1 - fIn) * 50}px, 0) scale(${0.96 + fIn * 0.04})`;
    finalEl.classList.toggle('is-live', fIn > 0.5);

    rail.style.setProperty('--p', p.toFixed(4));
    skip.classList.toggle('is-hidden', p > 0.9);
  };

  /* ----- events ----- */
  const onScroll = () => readScroll();
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onResize = () => { resize(); readScroll(); };
  const onGo = (e: Event) => {
    const i = Number((e.currentTarget as HTMLElement).dataset.go);
    scrollToP(progressForCard(i));
  };
  const onSkip = () => scrollToP(0.97);
  // Keyboard: focusing a card brings it to the front
  const onFocus = (e: FocusEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.im-card');
    if (card) scrollToP(progressForCard(Number(card.dataset.i)), true);
    else if (finalLinks.includes(e.target as HTMLElement)) scrollToP(0.985, true);
  };

  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
    else if (!en.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  });

  resize();
  readScroll();
  p = pTarget;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', onResize);
  section.addEventListener('focusin', onFocus);
  indexBtns.forEach((b) => b.addEventListener('click', onGo));
  skip.addEventListener('click', onSkip);
  io.observe(section);

  teardownFn = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', onResize);
    section.removeEventListener('focusin', onFocus);
    indexBtns.forEach((b) => b.removeEventListener('click', onGo));
    skip.removeEventListener('click', onSkip);
  };
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  teardownFn?.();
  teardownFn = null;
});
