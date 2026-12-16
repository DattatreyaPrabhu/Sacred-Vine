/**
 * The hub's two living backdrops (owner brief, 2026-12-16) and the sunrise dive.
 *   - Galaxy (owner image 1) behind the orbiting package cards: src/scripts/galaxy-scene.ts.
 *   - Sunrise over the Earth (owner image 2) behind "A journey beyond the ordinary":
 *     src/scripts/horizon-scene.ts. Hovering or focusing the title brightens the sunrise and
 *     its rays reach up towards the words, which glow.
 *   - Sunrise dive (click the title, ~4.5 s): the section settles into view, the words glow and
 *     fade, the camera falls towards the sunrise and down into golden clouds, the light fills the
 *     screen, the long Discover page opens beneath it and the light dissolves into golden dust.
 *     Esc, Skip or a tap goes straight to the page.
 * Three.js loads only as the hub comes near. Each scene draws only while on screen.
 * Reduced motion: still frames, and the title is an ordinary link. No WebGL: the CSS backdrops.
 */
import type { GalaxyScene } from './galaxy-scene';
import type { HorizonScene } from './horizon-scene';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const store = {
  set(k: string, v: string) { try { sessionStorage.setItem(k, v); } catch {} },
};

let teardown: (() => void) | null = null;
let horizon: HorizonScene | null = null;
let diving = false;
/** how far the visitor has scrolled through the sunrise section, 0..1: the sun climbs with it */
let rise = 0;

function init() {
  teardown?.();
  teardown = null;
  const hub = document.getElementById('hub');
  const gxStage = document.querySelector<HTMLElement>('[data-galaxy]');
  const hzStage = document.querySelector<HTMLElement>('[data-horizon]');
  if (!hub || !gxStage || !hzStage) return;

  const small = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
  const still = reduced();
  const off: Array<() => void> = [];
  const on = (el: EventTarget, type: string, fn: (e: any) => void, opts?: AddEventListenerOptions) => {
    el.addEventListener(type, fn, opts);
    off.push(() => el.removeEventListener(type, fn, opts));
  };

  let galaxy: GalaxyScene | null = null;
  let gxVisible = false;
  let hzVisible = false;
  let raf = 0;
  let dead = false;
  const t0 = performance.now();

  // pointer, eased
  let px = 0, py = 0, tx = 0, ty = 0;
  on(window, 'pointermove', (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // hover on the title
  const link = hzStage.querySelector<HTMLAnchorElement>('[data-sunrise]')!;
  let hoverTarget = 0, hover = 0;
  const hot = (v: number) => () => {
    hoverTarget = v;
    hzStage.classList.toggle('is-hot', v > 0);
  };
  on(link, 'pointerenter', hot(1));
  on(link, 'pointerleave', hot(0));
  on(link, 'focus', hot(1));
  on(link, 'blur', hot(0));

  /* ---------- Layout ---------- */
  const gxCanvas = gxStage.querySelector<HTMLCanvasElement>('.gx-canvas')!;
  const hzCanvas = hzStage.querySelector<HTMLCanvasElement>('.horizon__gl')!;
  const layoutGalaxy = () => {
    if (!galaxy) return;
    const r = gxStage.getBoundingClientRect();
    const ring = gxStage.querySelector<HTMLElement>('[data-verse-ring]');
    let cx = r.width / 2, cy = r.height * 0.55, cube = Math.min(r.width, r.height) * 0.3;
    if (ring) {
      const rr = ring.getBoundingClientRect();
      cx = rr.left + rr.width / 2 - r.left;
      cy = rr.top + rr.height / 2 - r.top;
      const rx = window.innerWidth < 768 ? window.innerWidth * 0.4 : Math.min(window.innerWidth * 0.36, 560);
      cube = rx * (window.innerWidth < 768 ? 0.7 : 0.62);
    }
    galaxy.layout(r.width, r.height, cx, cy, cube);
  };
  const layoutHorizon = () => {
    if (!horizon || diving) return;
    const r = hzStage.getBoundingClientRect();
    horizon.resize(r.width, r.height);
  };
  const relayout = () => {
    layoutGalaxy();
    layoutHorizon();
    if (still) draw(performance.now());
  };

  /* ---------- Scrolling through the sunrise ---------- */
  const run = hzStage.closest<HTMLElement>('.horizon-run');
  let riseTarget = 0;
  const onScroll = () => {
    if (!run || diving) return;
    const r = run.getBoundingClientRect();
    const span = Math.max(1, r.height - window.innerHeight);
    riseTarget = Math.min(1, Math.max(0, -r.top / span));
    hzStage.style.setProperty('--rise', riseTarget.toFixed(3));
  };
  on(window, 'scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Drawing ---------- */
  let lastHz = 0;
  const draw = (now: number) => {
    const t = (now - t0) / 1000;
    px += (tx - px) * 0.04;
    py += (ty - py) * 0.04;
    hover += (hoverTarget - hover) * 0.06;
    const rising = Math.abs(riseTarget - rise) > 0.001;
    rise += (riseTarget - rise) * 0.08;
    if (galaxy && (gxVisible || still)) galaxy.render(still ? 12 : t, still ? 0 : px, still ? 0 : py);
    // the sunrise changes slowly: 30 frames a second is plenty, unless the title is being hovered
    if (horizon && (hzVisible || still) && !diving && (still || now - lastHz > 31 || rising || Math.abs(hover - hoverTarget) > 0.01)) {
      lastHz = now;
      horizon.render(still ? 20 : t, hover, 0, still ? 0.35 : rise);
    }
  };
  const loop = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    if (!gxVisible && !hzVisible) return;
    draw(now);
  };

  /* ---------- Loading ---------- */
  let loading = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const [{ createGalaxy }, { createHorizon }] = await Promise.all([import('./galaxy-scene'), import('./horizon-scene')]);
      if (dead) return;
      galaxy = createGalaxy(gxCanvas, small);
      horizon = createHorizon(hzCanvas, small);
      relayout();
      draw(performance.now());
      gxStage.classList.add('is-live');
      hzStage.classList.add('is-live');
      if (!still) raf = requestAnimationFrame(loop);
      else setTimeout(() => draw(performance.now()), 600); // once the Earth's texture is in
    } catch {
      // no WebGL: the CSS backdrops stay
    }
  };

  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); near.disconnect(); } }, { rootMargin: '120% 0px' });
  near.observe(hub);
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === gxStage) gxVisible = e.isIntersecting;
      else hzVisible = e.isIntersecting;
    }
  }, { rootMargin: '80px 0px' });
  seen.observe(gxStage);
  seen.observe(hzStage);

  let rz = 0;
  on(window, 'resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(relayout); });
  // the ring's place moves with late layout (fonts, the intro's pinned height)
  const ro = new ResizeObserver(() => relayout());
  ro.observe(gxStage);
  ro.observe(hzStage);

  // warm the long page while the sunrise is near
  const warm = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    warm.disconnect();
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = link.href;
    document.head.appendChild(l);
  }, { rootMargin: '50% 0px' });
  warm.observe(hzStage);

  /* ---------- The dive ---------- */
  on(link, 'click', (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (still || !horizon || diving) return; // ordinary page change
    e.preventDefault();
    e.stopImmediatePropagation();
    dive(link, hzStage);
  });

  teardown = () => {
    dead = true;
    cancelAnimationFrame(raf);
    near.disconnect();
    seen.disconnect();
    warm.disconnect();
    ro.disconnect();
    off.forEach((f) => f());
    galaxy?.dispose();
    galaxy = null;
    if (!diving) {
      horizon?.dispose();
      horizon = null;
    }
  };
}

function bypassViewTransition() {
  const d = document as any;
  const original = d.startViewTransition;
  if (original) {
    d.startViewTransition = (cb: () => Promise<void> | void) => {
      const done = Promise.resolve().then(cb);
      const after = done.then(() => {});
      return { updateCallbackDone: after, ready: after, finished: after, skipTransition() {}, types: new Set() };
    };
  }
  return () => {
    if (original) d.startViewTransition = original;
  };
}

const SKIP = { en: 'Skip', es: 'Saltar' };
/** timeline, seconds */
const D = { settle: 0.55, fall: 0.5, fallEnd: 3.2, clouds: 1.7, wash: 2.55, nav: 3.3, out: 1.3 };

async function dive(link: HTMLAnchorElement, stage: HTMLElement) {
  const scene = horizon;
  if (!scene) return;
  diving = true;
  const root = document.documentElement;
  const lang = root.lang?.startsWith('es') ? 'es' : 'en';
  stage.classList.add('is-diving', 'is-hot');

  // 1. settle: bring the sunrise exactly into view
  const top = stage.getBoundingClientRect().top;
  if (Math.abs(top) > 4) {
    const lenis = (window as any).svLenis;
    const y = window.scrollY + top;
    if (lenis) lenis.scrollTo(y, { duration: D.settle, easing: (x: number) => 1 - Math.pow(1 - x, 3) });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }

  // 2. the layer over everything, on <html> so it survives the page change
  const layer = document.createElement('div');
  layer.className = 'sunrise';
  layer.setAttribute('role', 'presentation');
  layer.innerHTML =
    '<div class="sunrise__clouds"><i></i><i></i><i></i></div>' +
    '<div class="sunrise__wash"></div>' +
    `<button type="button" class="sunrise__skip eyebrow">${SKIP[lang]}</button>`;
  root.appendChild(layer);
  root.classList.add('is-sunrising');
  const clouds = layer.querySelector<HTMLElement>('.sunrise__clouds')!;
  const wash = layer.querySelector<HTMLElement>('.sunrise__wash')!;

  let t = 0;
  let last = performance.now();
  let skipped = false;
  let moved = false;
  const skip = () => {
    if (t < D.nav) skipped = true;
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') skip(); };
  layer.addEventListener('click', skip);
  window.addEventListener('keydown', onKey);

  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const frame = () => {
    const now = performance.now();
    t += Math.min((now - last) / 1000, 0.05); // never jump a stage on a slow frame
    last = now;
    if (skipped) t = Math.max(t, D.nav);
    // the canvas joins the layer once the section has settled in view
    if (!moved && t >= D.settle - 0.05) {
      moved = true;
      const c = scene.canvas;
      c.classList.add('sunrise__gl');
      layer.prepend(c);
      scene.resize(window.innerWidth, window.innerHeight);
    }
    const fall = ease(smooth(D.fall, D.fallEnd, t) ** 1);
    const hover = 1;
    scene.render(8 + t, hover, fall, rise);
    const c = smooth(D.clouds, D.nav, t);
    clouds.style.opacity = String(c * (1 - smooth(D.nav + 0.1, D.nav + 0.7, t)));
    clouds.style.setProperty('--k', String(c));
    wash.style.opacity = String(smooth(D.wash, D.nav, t) * (1 - smooth(D.nav + 0.15, D.nav + D.out, t)));
  };

  // 3. run up to the moment the light fills the screen
  await new Promise<void>((done) => {
    const tick = () => {
      frame();
      if (t >= D.nav) return done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // 4. open the long page beneath the light
  store.set('sv-welcomed', '1'); // the sunrise is its own welcome
  const restore = bypassViewTransition();
  const canvas = scene.canvas;
  canvas.style.opacity = '0';
  try {
    const { navigate } = await import('astro:transitions/client');
    await navigate(link.href);
  } catch {
    location.href = link.href;
    return;
  } finally {
    restore();
  }
  root.classList.remove('is-sunrising');
  // the old page's scene is gone with it
  scene.dispose();
  canvas.remove();
  if (horizon === scene) horizon = null;

  // 5. the light dissolves into golden dust
  layer.classList.add('is-out');
  await new Promise<void>((done) => {
    const tick = () => {
      const now = performance.now();
      t += Math.min((now - last) / 1000, 0.05);
      last = now;
      wash.style.opacity = String(1 - smooth(D.nav + 0.15, D.nav + D.out, t));
      clouds.style.opacity = String(1 - smooth(D.nav, D.nav + 0.6, t));
      if (t >= D.nav + D.out) return done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  layer.remove();
  window.removeEventListener('keydown', onKey);
  diving = false;
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  teardown?.();
  teardown = null;
});
