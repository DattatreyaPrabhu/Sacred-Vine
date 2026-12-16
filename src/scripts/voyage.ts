/**
 * The passage: from the home page's galaxy to a package or destination page, and back again
 * (owner brief, 2026-12-15, revised with the owner's reference images and their aerial river film).
 *
 * Forwards (any a[data-voyage]):
 *   a swirl of stars and particles around the visitor, over the page → it fades as the portal opens →
 *   through a portal of violet and blue rings, gold sparks and streaks (3D, passage-scene.ts) →
 *   out into space, the glowing blue Earth turns to the Amazon as we fall → down through the clouds →
 *   the owner's aerial film of the river → "Welcome to the Amazon", radiant (lotus, rays, Explore button) →
 *   the words break into golden dust as a wash of sunlight reveals the page.
 * Backwards (the browser's Back from a page the passage opened, or "All destinations", a[data-voyage-back]):
 *   the same swirl over the page → up out of the clouds, the Earth falls away, back through the portal → the hub.
 * The layer lives on <html>, outside <body>, so it carries on while the page changes beneath it.
 * Skip button, Esc or a tap: straight to the page. Phones: fewer particles, no bloom.
 * Reduced motion: no passage; the page opens and the welcome fades in and out.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-voyage';
const WELCOMED = 'sv-welcomed';
const TRAIL = 'sv-passage-trail';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => Math.min(window.innerWidth, window.innerHeight) < 700 || window.innerWidth < 900;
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
const lang = () => (document.documentElement.lang === 'es' ? 'es' : 'en') as 'en' | 'es';
const norm = (p: string) => p.replace(/\/+$/, '') || '/';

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

/* ---------- Media ---------- */
const FILM = {
  lg: '/media/voyage/river-aerial-1080.mp4',
  sm: '/media/voyage/river-aerial-720.mp4',
  poster: '/media/voyage/river-aerial-poster.webp',
};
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

const SKIP = { en: 'Skip', es: 'Saltar' };

function buildLayer(film: boolean) {
  const el = document.createElement('div');
  el.className = 'voy psg';
  el.setAttribute('role', 'presentation');
  el.innerHTML =
    '<canvas class="voy__gl psg__gl"></canvas>' +
    (film
      ? `<div class="psg__film"><video class="psg__video" muted playsinline preload="auto" poster="${FILM.poster}"><source src="${small() ? FILM.sm : FILM.lg}" type="video/mp4"></video><i class="psg__sunset"></i><i class="psg__vignette"></i></div>`
      : '') +
    '<canvas class="psg__swirl"></canvas><i class="psg__flash"></i><i class="psg__wash"></i>' +
    `<button type="button" class="voy__skip">${SKIP[lang()]} <span aria-hidden="true">→</span></button>`;
  document.documentElement.appendChild(el);
  return {
    el,
    canvas: el.querySelector<HTMLCanvasElement>('.psg__gl')!,
    swirlCanvas: el.querySelector<HTMLCanvasElement>('.psg__swirl')!,
    film: el.querySelector<HTMLElement>('.psg__film'),
    video: el.querySelector<HTMLVideoElement>('.psg__video'),
    flash: el.querySelector<HTMLElement>('.psg__flash')!,
    wash: el.querySelector<HTMLElement>('.psg__wash')!,
    skipBtn: el.querySelector<HTMLButtonElement>('.voy__skip')!,
  };
}

/* ---------- The swirl: stars and particles circling the visitor, over the page ---------- */
function makeSwirl(canvas: HTMLCanvasElement) {
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);
  // a soft glow, drawn once and stamped for every particle
  const sprite = (rgb: string) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, `rgba(${rgb},0.9)`);
    g.addColorStop(0.5, `rgba(${rgb},0.22)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  };
  const sprites = [sprite('255,206,120'), sprite('255,232,180'), sprite('176,124,255'), sprite('120,170,255'), sprite('255,255,255'), sprite('255,150,210')];
  const R = Math.hypot(W, H) / 2;
  const N = small() ? 1100 : 2600;
  const parts = Array.from({ length: N }, (_, i) => {
    const arm = i % 5;
    const r0 = Math.pow(Math.random(), 0.6) * R * 1.05 + 14;
    return {
      r0,
      a0: (arm / 5) * Math.PI * 2 + Math.log(r0 / 14 + 1) * 1.6 + (Math.random() - 0.5) * 0.7,
      s: (Math.random() < 0.07 ? 4.2 : 1.2 + Math.random() * 2.2) * (small() ? 1.15 : 1),
      sp: sprites[Math.random() < 0.5 ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * sprites.length)],
      tw: Math.random() * 10,
      d: Math.random() * 0.2, // when it appears
    };
  });
  const cx = W / 2, cy = H / 2;
  /** k: 0 → 1 over the swirl's life; dir: 1 inward (forwards), -1 outward (leaving) */
  return (k: number, alpha: number, dir = 1) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    if (alpha <= 0.001) return;
    ctx.globalCompositeOperation = 'lighter';
    // the swirl gathers pace and draws in towards the heart
    const spin = 0.6 * k + 3.2 * Math.pow(k, 2.4);
    const pull = dir > 0 ? 1 - 0.55 * Math.pow(k, 1.8) : 0.55 + 0.45 * Math.pow(1 - k, 1.5);
    for (const p of parts) {
      const show = smooth(p.d, p.d + 0.25, k);
      if (show <= 0) continue;
      const r = p.r0 * pull;
      // inner particles turn faster: the arms wind tighter
      const a = p.a0 + spin * (0.6 + 90 / (p.r0 + 60)) * dir;
      // a short trail behind each particle
      for (let j = 3; j >= 0; j--) {
        const aj = a - j * 0.025 * (0.6 + 90 / (p.r0 + 60)) * (0.5 + 3 * k) * dir;
        const x = cx + Math.cos(aj) * r, y = cy + Math.sin(aj) * r * 0.82;
        const s = p.s * (1 - j * 0.2) * 6.5;
        ctx.globalAlpha = alpha * show * (j === 0 ? 1 : 0.45 / j) * (0.7 + 0.3 * Math.sin(k * 30 + p.tw));
        ctx.drawImage(p.sp, x - s / 2, y - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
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
  const onBtn = (e: Event) => {
    e.stopPropagation();
    fn();
  };
  btn.addEventListener('click', onBtn);
  el.addEventListener('pointerdown', onTap);
  window.addEventListener('keydown', onKey);
  return () => {
    window.removeEventListener('keydown', onKey);
    el.removeEventListener('pointerdown', onTap);
    btn.removeEventListener('click', onBtn);
  };
}

const ctaFor = (path: string) =>
  /\/retreats/.test(path)
    ? { en: 'Explore Retreat', es: 'Explorar el retiro' }[lang()]
    : { en: 'Explore', es: 'Explorar' }[lang()];

/* ---------- Forwards: a card click ---------- */
let busy = false;
const NAV_AT = 2.2;

async function passage(link: HTMLAnchorElement) {
  busy = true;
  (window as any).svLenis?.stop();
  const root = document.documentElement;
  root.classList.add('is-voyaging', 'is-passing');
  link.closest('.hub-slot, .verse__slot')?.classList.add('is-chosen');
  const { el, canvas, swirlCanvas, film, video, flash, wash, skipBtn } = buildLayer(true);
  const drawSwirl = makeSwirl(swirlCanvas);
  el.classList.add('is-on');
  video?.load();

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

  // the swirl starts at once, while the 3D scene gets ready behind it
  let scene: import('./passage-scene').PassageScene | null = null;
  let P = { open: 0.8, cloud: 6.2, film: 7.0, welcome: 8.0 };
  const sceneReady = loadScene()
    .then((mod) => {
      scene = mod.createPassage(canvas, small());
      P = mod.P;
    })
    .catch((err) => console.warn('passage: no WebGL', err));

  let skipped = false;
  let welcomeP: Promise<void> | null = null;
  let filmStarted = false;
  let sceneFailed = false;
  sceneReady.then(() => (sceneFailed = !scene));
  const onResize = () => scene?.resize();
  window.addEventListener('resize', onResize);

  // a soft wash of golden sunlight: rises as the words break into dust
  let washing: Promise<void> | null = null;
  const washIn = () =>
    (washing ||= tween(skipped ? 380 : 900, (k) => (wash.style.opacity = String(Math.max(Number(wash.style.opacity) || 0, easeIO(k))))));
  const cta = ctaFor(new URL(link.href).pathname);

  let stop = () => {};
  let unSkip = () => {};
  await new Promise<void>((done) => {
    unSkip = listenSkip(el, skipBtn, 0.4, () => {
      if (skipped || welcomeP) return;
      skipped = true;
      done();
    });
    let clock = 0; // the passage's own time: it waits for the scene if the swirl outruns it
    let last = 0;
    stop = loop((s) => {
      const dt = Math.min(s - last, 0.12); // a slow frame never skips a stage
      last = s;
      // hold the clock just before the portal opens until the 3D scene is ready
      if (scene || sceneFailed || clock < P.open - 0.1) clock += dt;
      // no 3D at all: straight to the film
      if (sceneFailed && clock < P.film) clock = P.film;
      const t = clock;
      if (skipped) {
        scene?.render(t);
        return;
      }
      if (!scene && !sceneFailed) {
        // still loading: keep swirling
        drawSwirl(clamp(t / 1.6), 1);
        return;
      }
      scene?.render(t);
      if (t > NAV_AT) go();
      // the swirl circles the visitor, then fades as the portal opens
      drawSwirl(clamp(t / 1.6), 1 - smooth(1.0, 1.7, t), 1);
      canvas.style.opacity = String(smooth(P.open - 0.3, P.open + 0.4, t) * (1 - smooth(P.film, P.film + 0.6, t)));
      // a soft flash as we enter the portal; a bright white-gold one as we break through the clouds
      flash.style.opacity = String(
        0.45 * smooth(P.open - 0.2, P.open + 0.1, t) * (1 - smooth(P.open + 0.1, P.open + 0.7, t)) +
          0.8 * smooth(P.cloud + 0.45, P.film - 0.05, t) * (1 - smooth(P.film, P.film + 0.6, t)),
      );
      el.classList.toggle('psg--white', t > P.cloud);
      if (video && !filmStarted && t > P.film - 0.7) {
        filmStarted = true;
        video.currentTime = 0;
        video.play().catch(() => {});
      }
      if (film) {
        film.style.opacity = String(smooth(P.film - 0.3, P.film + 0.2, t));
        film.style.setProperty('--push', String(1.14 - 0.1 * smooth(P.film, P.film + 7, t)));
      }
      skipBtn.classList.toggle('is-shown', t > 0.6 && t < P.welcome);
      if (!welcomeP && t >= P.welcome)
        welcomeP = welcome(el, { hold: 2600, dissolve: 1100, cta, onBreak: washIn }).then(done);
    });
  });
  unSkip();
  setTimeout(() => stop(), skipped ? 900 : 1700);

  go();
  skipBtn.remove();
  store.set(WELCOMED, '1');
  store.del(KEY);
  await washIn();
  root.classList.remove('is-passing');
  root.classList.add('voy-reveal');
  await tween(850, (k) => (el.style.opacity = String(1 - easeIO(k))));
  window.removeEventListener('resize', onResize);
  video?.pause();
  el.remove();
  setTimeout(() => (scene as any)?.dispose(), 0);
  root.classList.remove('is-voyaging');
  setTimeout(() => root.classList.remove('voy-reveal'), 1200);
  (window as any).svLenis?.start();
  busy = false;
}

/* ---------- Backwards: Back, or "All destinations" ---------- */
const BACK_RATE = 1.6; // seconds of the passage per second

/** Plays the passage in reverse. Resolves `covered` once the page is hidden, so it can change beneath. */
function reverse(opts: { cover?: boolean } = {}): Promise<void> {
  busy = true;
  (window as any).svLenis?.stop();
  const root = document.documentElement;
  root.classList.add('is-voyaging', 'is-passing');
  // a welcome still on screen gives way to the journey home
  document.querySelectorAll('.psg').forEach((x) => x.remove());
  const { el, canvas, swirlCanvas, flash, skipBtn } = buildLayer(false);
  const drawSwirl = makeSwirl(swirlCanvas);
  el.classList.add('is-on');
  // arriving on a freshly loaded hub: start in the dark, not over the page
  if (opts.cover) el.style.background = '#05040e';

  let covered!: () => void;
  const ready = new Promise<void>((r) => (covered = r));
  (async () => {
    let scene: import('./passage-scene').PassageScene | null = null;
    let P = { open: 0.8, cloud: 6.2, film: 7.0 };
    loadScene()
      .then((m) => {
        scene = m.createPassage(canvas, small());
        P = m.P;
      })
      .catch(() => {});
    const onResize = () => scene?.resize();
    window.addEventListener('resize', onResize);
    let skipped = false;
    const unSkip = listenSkip(el, skipBtn, 0.3, () => (skipped = true));
    skipBtn.classList.add('is-shown');
    let didCover = false;
    await new Promise<void>((done) => {
      let tEnd = -1;
      let t0 = -1; // when the scene starts playing
      let played = 0; // scene time played, capped per frame so a slow frame never skips a stage
      let last = 0;
      const stop = loop((s) => {
        const dt = Math.min(s - last, 0.12);
        last = s;
        // the swirl over the page, spinning outwards
        // (it keeps turning until the 3D scene is ready to take over)
        drawSwirl(clamp(s / 1.5), t0 < 0 ? 1 : 1 - smooth(0.2, 0.9, played), -1);
        if (s < 0.9 || (!scene && s < 3)) {
          flash.style.opacity = String(0.5 * smooth(0.5, 0.9, s));
          return;
        }
        if (t0 < 0) t0 = s;
        else played += dt;
        const from = P.cloud + 0.5;
        const t = Math.max(P.open, from - played * BACK_RATE);
        scene?.render(t);
        const show = smooth(0, 0.35, played);
        canvas.style.opacity = String(show);
        // white as we rise out of the clouds, clearing into space
        flash.style.opacity = String(Math.max(0.5 * (1 - show), smooth(P.cloud + 0.1, P.cloud + 0.5, t) * 0.9));
        el.classList.add('psg--white');
        if (!didCover && show >= 1) {
          didCover = true;
          covered();
        }
        // the hub shows through as we come out of the portal
        if (skipped || t <= P.open + 0.5 || !scene) {
          if (!didCover) {
            didCover = true;
            covered();
          }
          if (tEnd < 0) tEnd = s;
          const k = clamp((s - tEnd) / (skipped ? 0.45 : 0.8));
          el.style.opacity = String(1 - easeIO(k));
          if (k >= 1) {
            stop();
            done();
          }
        }
      });
    });
    unSkip();
    window.removeEventListener('resize', onResize);
    el.remove();
    setTimeout(() => (scene as any)?.dispose(), 0);
    root.classList.remove('is-voyaging', 'is-passing');
    (window as any).svLenis?.start();
    busy = false;
  })();
  return ready;
}

const isHome = (path: string) => norm(path) === '/' || norm(path) === '/es';

/** Back plays the passage in reverse: on the way out of any inner page to the hub, and out of any page the passage opened. */
document.addEventListener('astro:before-preparation', (e: any) => {
  if (busy || reduced() || e.direction !== 'back') return;
  const from = norm(e.from.pathname), to = norm(e.to.pathname);
  if (from === to) return; // a jump within the same page
  let trail: { from: string; to: string } | null = null;
  try { trail = JSON.parse(store.get(TRAIL) || 'null'); } catch {}
  const opened = !!trail && from === trail.to && to === trail.from;
  if (!opened && !(isHome(to) && !isHome(from))) return;
  store.del(TRAIL);
  store.del('sv-inner-at');
  const restore = bypassViewTransition();
  document.addEventListener('astro:after-swap', () => setTimeout(restore, 0), { once: true });
  const ready = reverse();
  const original = e.loader;
  e.loader = async () => {
    await ready;
    await original();
  };
});

async function leave(link: HTMLAnchorElement) {
  store.del(TRAIL);
  await reverse();
  const restore = bypassViewTransition();
  navigate(link.href).then(restore, () => {
    restore();
    location.href = link.href;
  });
}

/* ---------- Welcome to the Amazon ---------- */
const WELCOME = {
  en: { t: 'Welcome to the Amazon', s: 'Your journey continues…' },
  es: { t: 'Bienvenido a la Amazonía', s: 'Tu viaje continúa…' },
};

function lotus() {
  return `<svg viewBox="0 0 120 84" fill="none" stroke="url(#wl-g)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
    <defs><linearGradient id="wl-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset="1" stop-color="#e7b45e"/></linearGradient></defs>
    <path d="M60 8 C 49 27, 49 46, 60 64 C 71 46, 71 27, 60 8 Z"/>
    <path d="M60 64 C 43 56, 35 39, 37 21 C 50 30, 58 45, 60 64 Z"/>
    <path d="M60 64 C 77 56, 85 39, 83 21 C 70 30, 62 45, 60 64 Z"/>
    <path d="M60 64 C 39 64, 22 53, 15 37 C 32 37, 49 48, 60 64 Z"/>
    <path d="M60 64 C 81 64, 98 53, 105 37 C 88 37, 71 48, 60 64 Z"/>
    <path d="M60 64 C 45 70, 30 70, 20 64"/><path d="M60 64 C 75 70, 90 70, 100 64"/>
    <path d="M36 74 C 50 79, 70 79, 84 74"/>
  </svg>`;
}
const FILIGREE = `<svg viewBox="0 0 160 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">
  <path d="M2 12 H58"/><path d="M102 12 H158"/>
  <path d="M80 4 C 74 8, 74 16, 80 20 C 86 16, 86 8, 80 4 Z"/>
  <path d="M80 12 C 72 4, 62 4, 60 12 C 62 18, 70 18, 72 12"/><path d="M80 12 C 88 4, 98 4, 100 12 C 98 18, 90 18, 88 12"/>
</svg>`;

async function welcome(host: HTMLElement, opts: { hold?: number; cta?: string; dissolve?: number; onBreak?: () => void } = {}) {
  const w = WELCOME[lang()];
  const el = document.createElement('div');
  el.className = 'welcome welcome--divine';
  el.innerHTML =
    '<i class="welcome__rays"></i><i class="welcome__bloom"></i>' +
    `<div class="welcome__inner">` +
    `<span class="welcome__lotus"><i class="welcome__core"></i>${lotus()}</span>` +
    `<p class="welcome__title" data-w>${w.t}</p>` +
    `<p class="welcome__sub"><i></i><span data-w>${w.s}</span><i></i></p>` +
    (opts.cta ? `<button type="button" class="welcome__cta">${opts.cta} <span aria-hidden="true">→</span></button>` : '') +
    `<span class="welcome__foot">${FILIGREE}</span>` +
    `</div><canvas class="welcome__spark"></canvas>`;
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


/** A layer for the welcome alone (reduced motion, or a page change without a passage). */
async function welcomeOnly() {
  const el = document.createElement('div');
  el.className = 'voy psg is-on';
  el.innerHTML = `<div class="psg__film" style="opacity:1"><img class="psg__video" alt="" src="${FILM.poster}"><i class="psg__sunset"></i><i class="psg__vignette"></i></div>`;
  document.documentElement.appendChild(el);
  await welcome(el, { hold: 2200 });
  await tween(700, (k) => (el.style.opacity = String(1 - easeIO(k))));
  el.remove();
}

document.addEventListener(
  'click',
  (e) => {
    const link = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[data-voyage], a[data-voyage-back]');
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
      // ordinary page change; the welcome fades in on arrival after a card
      if (link.hasAttribute('data-voyage')) store.set(KEY, JSON.stringify({ at: Date.now() }));
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (link.hasAttribute('data-voyage-back')) leave(link);
    else passage(link);
  },
  true,
);

// arrival without a running passage: after a reduced-motion card click, a full reload,
// or the first page change of a visit that did not come through a card
document.addEventListener('astro:after-swap', () => {
  // the page beneath the layer is new: no blur on it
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

// remember when the visitor was last on an inner page, for a Back that reloads the home page
const INNER = 'sv-inner-at';
const LEFT = 'sv-left-at'; // when an inner page was last unloaded
window.addEventListener('pagehide', () => {
  if (!isHome(location.pathname)) store.set(LEFT, String(Date.now()));
});
function arrivedBack(within = 30 * 60 * 1000) {
  if (busy || reduced() || !isHome(location.pathname)) return;
  const at = Math.max(Number(store.get(INNER) || 0), Number(store.get(LEFT) || 0));
  if (!at || Date.now() - at > within) return;
  store.del(INNER);
  store.del(LEFT);
  reverse({ cover: true });
}
// a full page load by Back / Forward; or the site's router reloading the hub on Back
const navEntry = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
if (navEntry?.type === 'back_forward') arrivedBack();
else if (navEntry?.type === 'reload' && Date.now() - Number(store.get(LEFT) || 0) < 5000) arrivedBack(5000);
// restored from the browser's back-forward cache
window.addEventListener('pageshow', (e) => {
  if (e.persisted) arrivedBack();
});

document.addEventListener('astro:page-load', () => {
  if (!busy) document.documentElement.classList.remove('is-voyaging');
  if (!isHome(location.pathname)) store.set(INNER, String(Date.now()));
  if (document.querySelector('a[data-voyage], a[data-voyage-back]') && !reduced()) {
    // fetch the 3D scene while the visitor looks around, so the passage starts at once
    const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 600));
    idle(() => loadScene());
  }
});
