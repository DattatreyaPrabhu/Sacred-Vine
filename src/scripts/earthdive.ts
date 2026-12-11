/**
 * "Drop into the Amazon" (owner brief, 2026-12-11: ideas 1, 2 and 7).
 *
 * Dive (a hub card, [data-dive]): the chosen card glows, the stars stream past, the Earth
 * rushes up and turns to Peru, we fall into the clouds; the next page opens as the clouds part
 * over the rainforest.
 * Rise ([data-rise], "All destinations"): the clouds gather, we lift away and the Earth shrinks
 * back into the stars; the hub fades in out of space.
 *
 * The overlay is rebuilt on the new page from sessionStorage (like portal.ts), so the motion
 * continues across the page change. Reduced motion and modifier clicks navigate normally.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-dive';
const PERU: [number, number] = [-4.2, -73.3]; // Iquitos, roughly
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

let land: [number, number][] | null = null;
let loading: Promise<void> | null = null;
export const loadLand = () =>
  (loading ||= fetch('/data/land-dots.json')
    .then((r) => r.json())
    .then((d) => void (land = d))
    .catch(() => void (land = [])));

let busy = false;

export type Stage = {
  el: HTMLElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  clouds: HTMLElement;
  stars: { a: number; d: number; s: number; b: number }[];
};

export function buildStage(): Stage {
  const el = document.createElement('div');
  el.className = 'dive';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<canvas class="dive__sky"></canvas>' +
    '<div class="dive__clouds"><i class="dive__cloud dive__cloud--a"></i><i class="dive__cloud dive__cloud--b"></i><i class="dive__cloud dive__cloud--c"></i><i class="dive__haze"></i></div>';
  document.body.appendChild(el);
  const canvas = el.querySelector('canvas')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 320 }, () => ({ a: rnd() * Math.PI * 2, d: 0.02 + rnd() * 0.75, s: 0.4 + rnd() * 1.3, b: 0.3 + rnd() * 0.7 }));
  return { el, ctx, w, h, clouds: el.querySelector('.dive__clouds')!, stars };
}

/**
 * Draw one frame of space.
 * zoom: Earth radius as a share of the screen's short side. warp: how fast the stars stream (0..1).
 * turn: 0 = a general view of the globe, 1 = centred on Peru. dark: opacity of the space backdrop.
 */
export function drawSpace(st: Stage, zoom: number, warp: number, turn: number, dark: number) {
  const { ctx, w, h } = st;
  const cx = w / 2, cy = h / 2, m = Math.min(w, h), far = Math.hypot(w, h) / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.globalAlpha = dark;
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, far);
  bg.addColorStop(0, '#0d1430');
  bg.addColorStop(1, '#03050d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // stars, streaking outwards as we fall
  ctx.globalCompositeOperation = 'lighter';
  for (const s of st.stars) {
    const r0 = s.d * far;
    const r1 = r0 * (1 + warp * 0.9 * (0.4 + s.d));
    const x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0;
    const x1 = cx + Math.cos(s.a) * r1, y1 = cy + Math.sin(s.a) * r1;
    ctx.strokeStyle = `rgba(255,240,210,${s.b * dark})`;
    ctx.lineWidth = s.s;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 + 0.01, y1 + 0.01);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';

  // the Earth
  const R = zoom * m;
  if (R > 1) {
    const lat0 = (10 + (PERU[0] - 10) * turn) * (Math.PI / 180);
    const lon0 = (-20 + (PERU[1] + 20) * turn) * (Math.PI / 180);
    // atmosphere
    const atm = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25);
    atm.addColorStop(0, 'rgba(150,170,255,0.45)');
    atm.addColorStop(0.4, 'rgba(242,214,151,0.12)');
    atm.addColorStop(1, 'rgba(120,110,255,0)');
    ctx.fillStyle = atm;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2);
    ctx.fill();
    // ocean
    const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    sea.addColorStop(0, '#1d4a5a');
    sea.addColorStop(0.7, '#0b2433');
    sea.addColorStop(1, '#061421');
    ctx.fillStyle = sea;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    // land: emerald dots, warmer towards the Amazon
    // close to the ground the dots would turn into blocks: fade them into a rainforest canopy
    const near = smooth(0.9, 2.2, zoom);
    if (land && near < 1) {
      ctx.globalAlpha = dark * (1 - near);
      const dot = Math.min(6, Math.max(0.8, R * 0.011));
      const sp0 = Math.sin(lat0), cp0 = Math.cos(lat0);
      for (const [la, lo] of land) {
        const phi = la * (Math.PI / 180), lam = lo * (Math.PI / 180) - lon0;
        const cosc = sp0 * Math.sin(phi) + cp0 * Math.cos(phi) * Math.cos(lam);
        if (cosc <= 0) continue;
        const x = cx + R * Math.cos(phi) * Math.sin(lam);
        const y = cy - R * (cp0 * Math.sin(phi) - sp0 * Math.cos(phi) * Math.cos(lam));
        if (x < -dot || y < -dot || x > w + dot || y > h + dot) continue;
        const amazon = Math.abs(la + 5) < 12 && lo > -80 && lo < -50;
        ctx.fillStyle = amazon ? `rgba(120,200,120,${0.55 + cosc * 0.45})` : `rgba(242,214,151,${0.25 + cosc * 0.55})`;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }
      // a soft beacon where we are going
      const phi = PERU[0] * (Math.PI / 180), lam = PERU[1] * (Math.PI / 180) - lon0;
      const cosc = sp0 * Math.sin(phi) + cp0 * Math.cos(phi) * Math.cos(lam);
      if (cosc > 0 && turn > 0.3) {
        const x = cx + R * Math.cos(phi) * Math.sin(lam);
        const y = cy - R * (cp0 * Math.sin(phi) - sp0 * Math.cos(phi) * Math.cos(lam));
        const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(8, R * 0.08));
        g.addColorStop(0, `rgba(255,246,220,${0.9 * turn})`);
        g.addColorStop(1, 'rgba(242,214,151,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(8, R * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = dark;
    }
    if (near > 0) {
      const can = ctx.createRadialGradient(cx, cy * 1.1, 0, cx, cy, Math.min(R, far * 1.2));
      can.addColorStop(0, `rgba(58,92,52,${near})`);
      can.addColorStop(0.6, `rgba(28,58,36,${near})`);
      can.addColorStop(1, `rgba(12,32,22,${near})`);
      ctx.fillStyle = can;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
    }
    // night-side shading
    const shade = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.05);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(2,6,14,0.55)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function setClouds(st: Stage, amount: number, spread: number) {
  // amount: 0 clear → 1 white-out of cloud. spread: how far the layers have rushed past (scale).
  st.clouds.style.opacity = String(amount);
  st.clouds.style.setProperty('--sp', String(spread));
}

export function run(duration: number, step: (t: number) => void) {
  return new Promise<void>((done) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - t0) / duration);
      step(t);
      if (t < 1) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- Leaving ---------- */
async function dive(link: HTMLAnchorElement) {
  busy = true;
  (window as any).svLenis?.stop();
  link.closest('.hub-slot')?.classList.add('is-chosen');
  document.documentElement.classList.add('is-diving');
  await Promise.race([loadLand(), new Promise((r) => setTimeout(r, 400))]);
  const st = buildStage();
  st.el.classList.add('dive--in');
  await run(2100, (t) => {
    const e = ease(t);
    const zoom = 0.05 * Math.pow(60, smooth(0.08, 1, t)); // 0.05 → 3 screens: the Earth fills the view
    drawSpace(st, zoom, smooth(0, 0.5, t) * (1 - smooth(0.75, 1, t) * 0.5), smooth(0.1, 0.8, t), smooth(0, 0.22, t));
    setClouds(st, smooth(0.56, 0.92, t), 0.4 + e * 0.8);
  });
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ mode: 'dive', at: Date.now() }));
  } catch {}
  navigate(link.href).catch(() => (location.href = link.href));
}

async function rise(link: HTMLAnchorElement) {
  busy = true;
  (window as any).svLenis?.stop();
  document.documentElement.classList.add('is-diving');
  await Promise.race([loadLand(), new Promise((r) => setTimeout(r, 400))]);
  const st = buildStage();
  st.el.classList.add('dive--in');
  await run(1900, (t) => {
    // clouds gather, then we lift out of them and the Earth falls away beneath us
    setClouds(st, smooth(0, 0.35, t) * (1 - smooth(0.5, 0.8, t)), 1.4 - smooth(0, 0.6, t) * 0.9);
    const lift = smooth(0.42, 1, t);
    const zoom = 3 * Math.pow(1 / 20, lift); // 3 → 0.15
    drawSpace(st, zoom, lift * 0.35, 1 - lift * 0.6, smooth(0.38, 0.6, t));
  });
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ mode: 'rise', at: Date.now() }));
  } catch {}
  navigate(link.href).catch(() => (location.href = link.href));
}

/* ---------- Arriving ---------- */
function arrive() {
  let data: { mode: 'dive' | 'rise'; at: number } | null = null;
  try {
    data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    sessionStorage.removeItem(KEY);
  } catch {}
  document.documentElement.classList.remove('is-diving');
  busy = false;
  if (!data || Date.now() - data.at > 8000 || reduced()) return;
  const st = buildStage();
  st.el.classList.add('dive--arrive');

  if (data.mode === 'dive') {
    // inside the cloud: it thins and parts, the rainforest page appears beneath
    drawSpace(st, 0, 0, 1, 0);
    setClouds(st, 1, 1.2);
    run(1500, (t) => {
      setClouds(st, 1 - smooth(0.1, 1, t), 1.2 + ease(t) * 1.6);
    }).then(() => st.el.remove());
  } else {
    // out in space: the Earth recedes and the hub fades in
    run(1300, (t) => {
      drawSpace(st, 0.15 * Math.pow(0.2, ease(t)), 0.35 * (1 - t), 0.4, 1);
      st.el.style.opacity = String(1 - smooth(0.35, 1, t));
    }).then(() => st.el.remove());
  }
}

document.addEventListener(
  'click',
  (e) => {
    const link = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[data-dive], a[data-rise]');
    if (!link || busy || reduced()) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation(); // keep Astro's router and the portal from also handling this click
    if (link.hasAttribute('data-dive')) dive(link);
    else rise(link);
  },
  true,
);

document.addEventListener('astro:after-swap', arrive);
document.addEventListener('astro:page-load', () => {
  if (!sessionStorage.getItem(KEY)) {
    document.documentElement.classList.remove('is-diving');
    busy = false;
  }
  // warm the globe data so the first click starts at once
  if (document.querySelector('a[data-dive], a[data-rise]')) {
    ('requestIdleCallback' in window ? (window as any).requestIdleCallback : setTimeout)(() => loadLand());
  }
});
