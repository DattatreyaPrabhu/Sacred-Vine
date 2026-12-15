/**
 * The passage: from the home page's galaxy to a package or destination page (owner brief, 2026-12-15).
 * Replaces the 32-second voyage with a 6–10 second cinematic in real 3D (Three.js, src/scripts/passage-scene.ts):
 *   the galaxy around the visitor starts to swirl → stars appear and break into particle dust, the travel begins →
 *   we dive into the galaxy's core → a living tunnel of gold, violet, teal and rose light → the light slows into stars →
 *   down through the clouds → over the rainforest canopy in golden light → "Welcome to the Amazon" →
 *   a soft wash of golden sunlight and dust dissolves the scene and reveals the page.
 * The layer lives on <html>, outside <body>, so it carries on while the page changes beneath it (at ~2.2 s).
 * Skip button, Esc or a tap: straight to the page. The browser's Back button plays the passage in reverse,
 * rising from the forest back into the galaxy and the hub. Phones get fewer particles and no bloom.
 * Reduced motion: no passage; the page opens and the welcome fades in and out.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-voyage';
const WELCOMED = 'sv-welcomed';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

const TRAIL = 'sv-passage-trail';
const small = () => Math.min(window.innerWidth, window.innerHeight) < 700 || window.innerWidth < 900;
const FILM = { poster: '/media/voyage/amazon-aerial-poster.webp' };
const lang = () => (document.documentElement.lang === 'es' ? 'es' : 'en') as 'en' | 'es';
const norm = (p: string) => p.replace(/\/+$/, '') || '/';

type SceneMod = typeof import('./passage-scene');
let sceneMod: Promise<SceneMod> | null = null;
const loadScene = () => (sceneMod ||= import('./passage-scene'));

/** Change the page silently beneath the layer: no golden page-change bloom on top of it. */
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

function buildLayer() {
  const el = document.createElement('div');
  el.className = 'voy psg';
  el.setAttribute('role', 'presentation');
  el.innerHTML =
    '<canvas class="voy__gl psg__gl"></canvas><i class="psg__flash"></i><i class="psg__wash"></i>' +
    `<button type="button" class="voy__skip">${SKIP[lang()]} <span aria-hidden="true">→</span></button>`;
  document.documentElement.appendChild(el);
  return {
    el,
    canvas: el.querySelector<HTMLCanvasElement>('canvas')!,
    flash: el.querySelector<HTMLElement>('.psg__flash')!,
    wash: el.querySelector<HTMLElement>('.psg__wash')!,
    skipBtn: el.querySelector<HTMLButtonElement>('.voy__skip')!,
  };
}

/** Run a render loop until stop() is called; render receives the seconds since start. */
function loop(render: (s: number) => void) {
  let on = true;
  const t0 = performance.now();
  const tick = (now: number) => {
    if (!on) return;
    render((now - t0) / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => (on = false);
}

function listenSkip(el: HTMLElement, btn: HTMLButtonElement, after: number, fn: () => void) {
  const t0 = performance.now();
  const ok = () => performance.now() - t0 > after * 1000;
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && fn();
  const onTap = (e: PointerEvent) => {
    if (ok() && !(e.target as HTMLElement).closest('.welcome')) fn();
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    fn();
  });
  el.addEventListener('pointerdown', onTap);
  window.addEventListener('keydown', onKey);
  return () => {
    window.removeEventListener('keydown', onKey);
    el.removeEventListener('pointerdown', onTap);
  };
}

/* ---------- Forwards: a card click ---------- */
let busy = false;
const SKIP = { en: 'Skip', es: 'Saltar' };
const NAV_AT = 2.2;

async function passage(link: HTMLAnchorElement) {
  busy = true;
  (window as any).svLenis?.stop();
  const root = document.documentElement;
  root.classList.add('is-voyaging', 'is-passing');
  link.closest('.hub-slot, .verse__slot')?.classList.add('is-chosen');
  const { el, canvas, flash, wash, skipBtn } = buildLayer();

  let navigated = false;
  const go = () => {
    if (navigated) return;
    navigated = true;
    store.set(KEY, JSON.stringify({ at: Date.now() }));
    store.set(TRAIL, JSON.stringify({ from: norm(location.pathname), to: norm(new URL(link.href).pathname) }));
    const restore = bypassViewTransition();
    navigate(link.href).then(restore, () => {
      restore();
      location.href = link.href;
    });
  };

  let scene: import('./passage-scene').PassageScene | null = null;
  let P = { welcome: 6.4, core: 2.95, end: 9.2 };
  try {
    const mod = await loadScene();
    scene = mod.createPassage(canvas, small());
    P = mod.P;
  } catch (err) {
    console.warn('passage: no WebGL', err);
  }
  requestAnimationFrame(() => el.classList.add('is-on'));

  let skipped = false;
  let welcomeP: Promise<void> | null = null;
  const onResize = () => scene?.resize();
  window.addEventListener('resize', onResize);

  // a soft wash of golden sunlight: rises as the words break into dust
  let washing: Promise<void> | null = null;
  const washIn = () =>
    (washing ||= tween(skipped ? 380 : 900, (k) => (wash.style.opacity = String(Math.max(Number(wash.style.opacity) || 0, easeIO(k))))));
  let stop = () => {};
  let unSkip = () => {};
  await new Promise<void>((done) => {
    if (!scene) {
      // no 3D: a golden fade and the welcome
      canvas.style.opacity = '0';
      wash.style.opacity = '1';
      go();
      welcomeP = welcome(el, { hold: 1500, cls: 'welcome--gold' });
      return done();
    }
    unSkip = listenSkip(el, skipBtn, 0.4, () => {
      if (skipped || welcomeP) return;
      skipped = true;
      done();
    });
    stop = loop((t) => {
      scene!.render(t);
      if (skipped) return;
      if (t > NAV_AT) go();
      // the scene rises out of the hub: the home page's own galaxy, then ours, swirling around us
      canvas.style.opacity = String(clamp(t / 0.8));
      flash.style.opacity = String(0.4 * smooth(P.core - 0.35, P.core, t) * (1 - smooth(P.core, P.core + 0.55, t)));
      skipBtn.classList.toggle('is-shown', t > 0.6 && t < P.welcome);
      if (!welcomeP && t >= P.welcome) welcomeP = welcome(el, { hold: 1200, dissolve: 1100, cls: 'welcome--gold', onBreak: washIn }).then(done);
    });
  });
  unSkip();
  // keep the scene moving under the golden wash
  setTimeout(() => stop(), skipped ? 900 : 1700);

  // a soft wash of golden sunlight dissolves the scene and reveals the page
  go();
  skipBtn.remove();
  store.set(WELCOMED, '1');
  store.del(KEY);
  if (!scene && welcomeP) await welcomeP;
  await washIn();
  root.classList.remove('is-passing');
  root.classList.add('voy-reveal');
  await tween(850, (k) => (el.style.opacity = String(1 - easeIO(k))));
  window.removeEventListener('resize', onResize);
  el.remove();
  setTimeout(() => scene?.dispose(), 0);
  root.classList.remove('is-voyaging');
  setTimeout(() => root.classList.remove('voy-reveal'), 1200);
  (window as any).svLenis?.start();
  busy = false;
}

/* ---------- Backwards: the browser's Back button, from the page to the hub ---------- */
const BACK_FROM = 7.6; // start in the forest
const BACK_RATE = 1.9; // seconds of the passage per second

function reverse(): Promise<void> {
  busy = true;
  (window as any).svLenis?.stop();
  const root = document.documentElement;
  root.classList.add('is-voyaging');
  const { el, canvas, wash, skipBtn } = buildLayer();
  canvas.style.opacity = '0';
  el.classList.add('is-on');
  el.style.background = 'transparent';

  let covered!: () => void;
  const ready = new Promise<void>((r) => (covered = r));
  (async () => {
    // the page is washed in golden light
    const sceneP = loadScene()
      .then((m) => m.createPassage(canvas, small()))
      .catch(() => null);
    await tween(450, (k) => (wash.style.opacity = String(easeIO(k))));
    el.style.background = '';
    covered();
    const scene = await sceneP;
    const onResize = () => scene?.resize();
    window.addEventListener('resize', onResize);
    if (scene) {
      let skipped = false;
      const unSkip = listenSkip(el, skipBtn, 0.3, () => (skipped = true));
      skipBtn.classList.add('is-shown');
      await new Promise<void>((done) => {
        let tEnd = -1;
        const stop = loop((s) => {
          const t = Math.max(0, BACK_FROM - s * BACK_RATE);
          scene.render(t);
          canvas.style.opacity = '1';
          wash.style.opacity = String(1 - smooth(0, 0.55, s));
          // the hub shows through as the galaxy fades
          if (skipped || t <= 0.9) {
            if (tEnd < 0) tEnd = s;
            const k = clamp((s - tEnd) / (skipped ? 0.45 : 0.9));
            el.style.opacity = String(1 - easeIO(k));
            if (k >= 1) {
              stop();
              done();
            }
          }
        });
      });
      unSkip();
    } else {
      await tween(600, (k) => (el.style.opacity = String(1 - k)));
    }
    window.removeEventListener('resize', onResize);
    el.remove();
    setTimeout(() => scene?.dispose(), 0);
    root.classList.remove('is-voyaging');
    (window as any).svLenis?.start();
    busy = false;
  })();
  return ready;
}

document.addEventListener('astro:before-preparation', (e: any) => {
  if (busy || reduced() || e.direction !== 'back') return;
  const raw = store.get(TRAIL);
  if (!raw) return;
  let trail: { from: string; to: string } | null = null;
  try { trail = JSON.parse(raw); } catch {}
  if (!trail || norm(e.from.pathname) !== trail.to || norm(e.to.pathname) !== trail.from) return;
  store.del(TRAIL);
  const restore = bypassViewTransition();
  document.addEventListener('astro:after-swap', () => setTimeout(restore, 0), { once: true });
  const ready = reverse();
  const original = e.loader;
  e.loader = async () => {
    await ready;
    await original();
  };
});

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

async function welcome(host: HTMLElement, opts: { hold?: number; cls?: string; dissolve?: number; onBreak?: () => void } = {}) {
  const lang = (document.documentElement.lang === 'es' ? 'es' : 'en') as 'en' | 'es';
  const w = WELCOME[lang];
  const el = document.createElement('div');
  el.className = `welcome ${opts.cls || ''}`;
  el.innerHTML = `<div class="welcome__inner"><span class="welcome__lotus">${lotus()}</span><p class="welcome__title" data-w>${w.t}</p><p class="welcome__sub" data-w>${w.s}</p><span class="welcome__orn"><i></i><b></b><i></i></span></div><canvas class="welcome__spark"></canvas>`;
  host.appendChild(el);
  await document.fonts?.ready;
  requestAnimationFrame(() => el.classList.add('is-in'));

  let skip = false;
  const doSkip = () => (skip = true);
  window.addEventListener('pointerdown', doSkip, { once: true });
  window.addEventListener('keydown', doSkip, { once: true });
  window.addEventListener('wheel', doSkip, { once: true, passive: true });
  await tween(reduced() ? 1800 : opts.hold || 2600, () => {}, () => skip);
  window.removeEventListener('pointerdown', doSkip);
  window.removeEventListener('keydown', doSkip);
  window.removeEventListener('wheel', doSkip);

  if (reduced()) {
    el.classList.remove('is-in');
    await tween(600, () => {});
    el.remove();
    return;
  }
  opts.onBreak?.();
  await dissolve(el, opts.dissolve);
  el.remove();
}

/** The words break into golden sparkles that drift up and fade. */
async function dissolve(el: HTMLElement, ms = 1700) {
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
  await tween(ms, (t) => {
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
    passage(link);
  },
  true,
);

// arrival without a running passage: after a reduced-motion card click, a full reload,
// or the first page change of a visit that did not come through a card
document.addEventListener('astro:after-swap', () => {
  document.documentElement.classList.remove('is-passing');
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
  if (document.querySelector('a[data-voyage]') && !reduced()) {
    // fetch the 3D scene while the visitor looks around, so the passage starts at once
    const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 600));
    idle(() => loadScene());
  }
});
