import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import './portal';
import './earthdive';
import './voyage';
import './tilt';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Smooth scroll (once) ---------- */
let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
// Shared with page scripts (e.g. the immersive home) that need to scroll smoothly.
(window as any).svLenis = lenis;

/* ---------- Intro (once per session) ---------- */
let introDelay = 0;
try {
  if (!sessionStorage.getItem('sv-intro') && !reduced && document.getElementById('intro')) introDelay = 2.7;
  sessionStorage.setItem('sv-intro', '1');
} catch {}

/* ---------- Anchors ---------- */
function hashTarget(hash: string) {
  if (!hash || hash.length < 2) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}
function jumpTo(el: HTMLElement, smooth = false) {
  const top = el.getBoundingClientRect().top + window.scrollY;
  if (lenis) lenis.scrollTo(top, smooth ? { duration: 1.6 } : { immediate: true, force: true });
  else window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
}
// Links to an anchor on the page you are already on (menu, chapter rail, FAQ links):
// close the menu and glide there instead of reloading the page.
document.addEventListener(
  'click',
  (e) => {
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '')) return;
    const el = hashTarget(url.hash);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    if (root.classList.contains('menu-open')) document.querySelector<HTMLButtonElement>('[data-menu-toggle]')?.click();
    history.pushState(history.state, '', url.hash);
    requestAnimationFrame(() => jumpTo(el, true));
  },
  true,
);

/* ---------- Per-page setup ---------- */
let cleanups: Array<() => void> = [];
let observer: IntersectionObserver | null = null;
let ctx: gsap.Context | null = null;

function setup() {
  const delay = introDelay;
  introDelay = 0;

  root.classList.remove('menu-open', 'search-open');
  lenis?.start();
  // Land on #anchor (chapters of /discover), otherwise start at the top.
  const target = hashTarget(location.hash);
  if (target) {
    jumpTo(target);
    // once fonts and images settle, correct the position
    setTimeout(() => jumpTo(target), 450);
  } else lenis?.scrollTo(0, { immediate: true });

  // Reveal-on-scroll
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          observer?.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  document.querySelectorAll('[data-reveal],[data-mask]').forEach((el) => observer!.observe(el));

  // Soft wash of golden light as each section arrives
  if (!reduced) {
    const lightObs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-lit');
            lightObs.unobserve(e.target);
          }
        }
      },
      { threshold: 0.25 },
    );
    document.querySelectorAll('main > section').forEach((el, i) => i > 0 && lightObs.observe(el));
    cleanups.push(() => lightObs.disconnect());
  }

  startGoldDust();

  ctx = gsap.context(() => {
    if (reduced) return;

    // Heroes marked [data-hero-wait="2.5"] (owner, 2026-12-18, /retreats): the photo shows first; the words
    // wait until no transition layer covers the page, then that many seconds more, and rise in slow motion.
    const waiting: gsap.core.Tween[] = [];
    const waitEl = document.querySelector<HTMLElement>('[data-hero-wait]');

    // Split headlines into masked lines
    document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
      const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line-inner' });
      const isHero = el.hasAttribute('data-split-hero');
      gsap.set(el, { visibility: 'visible' });
      if (waitEl?.contains(el)) {
        waiting.push(gsap.from(split.lines, { yPercent: 115, rotate: 2, duration: 3, stagger: 0.28, ease: 'power2.out', paused: true }));
        return;
      }
      gsap.from(split.lines, {
        yPercent: 115,
        rotate: 2,
        duration: isHero ? 1.7 : 1.4,
        stagger: 0.12,
        ease: 'expo.out',
        delay: isHero ? delay + 0.25 : 0,
        scrollTrigger: isHero ? undefined : { trigger: el, start: 'top 88%' },
      });
    });

    // Hero entrance helpers
    gsap.utils.toArray<HTMLElement>('[data-hero-fade]').forEach((el, i) => {
      if (waitEl?.contains(el)) {
        waiting.push(gsap.from(el, { opacity: 0, y: 24, duration: 2.6, ease: 'power2.out', paused: true }));
        return;
      }
      gsap.from(el, { opacity: 0, y: 24, duration: 1.4, ease: 'power3.out', delay: delay + 0.9 + i * 0.12 });
    });

    if (waitEl && waiting.length) {
      const hold = (parseFloat(waitEl.dataset.heroWait || '2.5') || 2.5) * 1000;
      // the site's opening logo screen (first page of a visit) counts as covering the page too
      const introEl = document.getElementById('intro');
      const introOn = () => {
        if (!introEl) return false;
        const c = getComputedStyle(introEl);
        return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.02;
      };
      // covered = the passage, welcome, portal or sunrise layer is still over the page
      const covered = () =>
        root.classList.contains('is-voyaging') ||
        root.classList.contains('is-portaling') ||
        !!document.querySelector('.voy, .portal, .sunrise') ||
        introOn();
      // count only time the page is actually on screen and running (each frame counts for at most 0.1 s)
      let shown = 0;
      let last = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const dt = Math.min(now - last, 100);
        last = now;
        shown = covered() || document.hidden ? 0 : shown + dt;
        if (shown >= hold) return waiting.forEach((t) => t.play());
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      cleanups.push(() => cancelAnimationFrame(raf));
    }

    // Parallax
    gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
      const amt = parseFloat(el.dataset.parallax || '0.15');
      gsap.fromTo(
        el,
        { yPercent: -amt * 50 },
        {
          yPercent: amt * 50,
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    });

    // Slow follow (owner, 2026-12-18): photos behind titles drift a little behind the scroll.
    // Opt-in with [data-follow]; the lagging scrub gives the slow-motion feel. Existing parallax is unchanged.
    gsap.utils.toArray<HTMLElement>('[data-follow]').forEach((el) => {
      const amt = parseFloat(el.dataset.follow || '0.16');
      gsap.fromTo(
        el,
        { yPercent: -amt * 50 },
        {
          yPercent: amt * 50,
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: 1.8 },
        },
      );
    });

    // Hero media zoom-out on scroll
    gsap.utils.toArray<HTMLElement>('[data-hero-media]').forEach((el) => {
      gsap.to(el, {
        scale: 1.12,
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    // Horizontal scroll sections (desktop)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      gsap.utils.toArray<HTMLElement>('[data-hscroll]').forEach((section) => {
        const track = section.querySelector<HTMLElement>('[data-hscroll-track]');
        if (!track) return;
        const dist = () => track.scrollWidth - window.innerWidth + 80;
        gsap.to(track, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${dist()}`,
            scrub: 0.8,
            pin: true,
            invalidateOnRefresh: true,
          },
        });
      });
    });

    // Line draw
    gsap.utils.toArray<HTMLElement>('[data-draw]').forEach((el) => {
      gsap.fromTo(el, { scaleY: 0 }, {
        scaleY: 1, ease: 'none', transformOrigin: 'top',
        scrollTrigger: { trigger: el.parentElement || el, start: 'top 70%', end: 'bottom 70%', scrub: true },
      });
    });
  });

  bindHeader();
  bindMenu();
  bindSearch();
  bindMagnetic();
  bindCursor();
  bindLightbox();
  bindFilters();
  bindSteps();
  bindForms();

  requestAnimationFrame(() => ScrollTrigger.refresh());
}

function teardown() {
  observer?.disconnect();
  ctx?.revert();
  ScrollTrigger.getAll().forEach((t) => t.kill());
  cleanups.forEach((fn) => fn());
  cleanups = [];
}

function on<K extends keyof WindowEventMap>(target: Window, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions): void;
function on(target: EventTarget, type: string, fn: (e: any) => void, opts?: AddEventListenerOptions): void;
function on(target: EventTarget, type: string, fn: (e: any) => void, opts?: AddEventListenerOptions) {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
}

/* ---------- Golden particles ---------- */
type Mote = { x: number; y: number; r: number; vx: number; vy: number; tw: number; ph: number; hue: number };
function startGoldDust() {
  if (reduced) return;
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-gold-dust]').forEach((canvas) => {
    if (getComputedStyle(canvas).display === 'none') return; // hidden on inner pages
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;
    const density = parseFloat(canvas.dataset.goldDust || '1');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, motes: Mote[] = [], raf = 0, visible = false;

    const seed = () => {
      const count = Math.round(((w * h) / 26000) * density);
      motes = Array.from({ length: Math.min(count, 140) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.08 - Math.random() * 0.28,
        tw: 0.004 + Math.random() * 0.012,
        ph: Math.random() * Math.PI * 2,
        hue: Math.random(),
      }));
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.max(1, w * dpr);
      canvas.height = Math.max(1, h * dpr);
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    const draw = () => {
      ctx2d.clearRect(0, 0, w, h);
      ctx2d.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        m.x += m.vx + Math.sin(m.ph) * 0.08;
        m.y += m.vy;
        m.ph += m.tw;
        if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        const a = 0.25 + (Math.sin(m.ph * 2) + 1) * 0.3;
        const g = ctx2d.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 5);
        const col = m.hue > 0.5 ? '255,226,150' : '242,190,100';
        g.addColorStop(0, `rgba(${col},${a})`);
        g.addColorStop(0.35, `rgba(${col},${a * 0.35})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx2d.fillStyle = g;
        ctx2d.beginPath();
        ctx2d.arc(m.x, m.y, m.r * 5, 0, Math.PI * 2);
        ctx2d.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });
    const ro = new ResizeObserver(resize);
    resize();
    ro.observe(canvas);
    io.observe(canvas);
    cleanups.push(() => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); });
  });
}

/* ---------- Header: solid on scroll, hide on scroll down ---------- */
function bindHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  let last = 0;
  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    header.classList.toggle('is-hidden', y > 320 && y > last && !root.classList.contains('menu-open'));
    last = y;
  };
  update();
  on(window, 'scroll', update, { passive: true });
}

/* ---------- Menu ---------- */
function bindMenu() {
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.getElementById('menu');
  if (!btn || !menu) return;
  const set = (open: boolean) => {
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    if (open) lenis?.stop();
    else lenis?.start();
  };
  on(btn, 'click', () => set(!root.classList.contains('menu-open')));
  on(document, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) set(false);
  });

  const previews = menu.querySelectorAll<HTMLElement>('[data-preview]');
  const current = menu.querySelector<HTMLElement>('[aria-current="page"]')?.dataset.previewTarget ?? '0';
  const show = (i: string) => previews.forEach((p) => p.classList.toggle('is-on', p.dataset.preview === i));
  show(current);
  menu.querySelectorAll<HTMLElement>('[data-preview-target]').forEach((a) => {
    on(a, 'mouseenter', () => show(a.dataset.previewTarget!));
    on(a, 'focus', () => show(a.dataset.previewTarget!));
  });
}

/* ---------- Search (Pagefind) ---------- */
// One Pagefind instance per language: it picks its index from <html lang> at init.
const pagefinds = new Map<string, any>();
async function loadPagefind() {
  const lang = document.documentElement.lang || 'en';
  if (pagefinds.has(lang)) return pagefinds.get(lang);
  const path = `/pagefind/pagefind.js?lang=${lang}`;
  const pf = await import(/* @vite-ignore */ path);
  await pf.options?.({ excerptLength: 22 });
  pagefinds.set(lang, pf);
  return pf;
}

function bindSearch() {
  const dialog = document.getElementById('search');
  const input = document.getElementById('search-input') as HTMLInputElement | null;
  const list = document.getElementById('search-results');
  const status = document.getElementById('search-status');
  if (!dialog || !input || !list || !status) return;
  const hint = status.textContent || '';

  const open = () => {
    root.classList.add('search-open');
    dialog.setAttribute('aria-hidden', 'false');
    lenis?.stop();
    setTimeout(() => input.focus(), 80);
    loadPagefind().catch(() => (status.textContent = dialog.dataset.unavailable || ''));
  };
  const close = () => {
    root.classList.remove('search-open');
    dialog.setAttribute('aria-hidden', 'true');
    if (!root.classList.contains('menu-open')) lenis?.start();
  };

  document.querySelectorAll('[data-search-open]').forEach((b) => on(b, 'click', open));
  dialog.querySelectorAll('[data-search-close]').forEach((b) => on(b, 'click', close));
  on(document, 'keydown', (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && root.classList.contains('search-open')) close();
  });

  let seq = 0;
  on(input, 'input', async () => {
    const q = input.value.trim();
    const mine = ++seq;
    if (!q) {
      list.innerHTML = '';
      status.textContent = hint;
      return;
    }
    let pf;
    try {
      pf = await loadPagefind();
    } catch {
      status.textContent = dialog.dataset.unavailable || '';
      return;
    }
    const res = await pf.debouncedSearch(q, {}, 180);
    if (!res || mine !== seq) return;
    const data = await Promise.all(res.results.slice(0, 8).map((r: any) => r.data()));
    if (mine !== seq) return;
    status.textContent = data.length ? `${res.results.length} ${dialog.dataset.results || ''}` : dialog.dataset.empty || '';
    list.innerHTML = data
      .map(
        (d: any, i: number) => `
        <li>
          <a href="${d.url.replace(/\.html$/, '').replace(/\/index$/, '/')}" class="group flex gap-5 rounded-xl px-3 py-4 transition hover:bg-bone/5">
            <span class="index-num w-8 shrink-0 pt-1 text-gold">${String(i + 1).padStart(2, '0')}</span>
            <span>
              <span class="block font-display text-2xl text-bone group-hover:italic">${d.meta?.title ?? ''}</span>
              <span class="mt-1 block text-sm leading-relaxed text-bone/60">${d.excerpt}</span>
            </span>
          </a>
        </li>`,
      )
      .join('');
    list.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  });
}

/* ---------- Magnetic buttons ---------- */
function bindMagnetic() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    on(el, 'mousemove', (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    on(el, 'mouseleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* ---------- Cursor ---------- */
let cursorBound = false;
function bindCursor() {
  const cursor = document.getElementById('cursor');
  if (!cursor || !finePointer || reduced) return;
  const label = cursor.querySelector<HTMLElement>('.cursor-label')!;
  if (!cursorBound) {
    cursorBound = true;
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3.out' });
    window.addEventListener('mousemove', (e) => {
      cursor.classList.add('is-active');
      xTo(e.clientX);
      yTo(e.clientY);
    });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-active'));
  }
  cursor.classList.remove('is-hover', 'is-media');
  document.querySelectorAll<HTMLElement>('a, button, label, summary, [data-cursor]').forEach((el) => {
    on(el, 'mouseenter', () => {
      const text = el.dataset.cursor;
      if (text) {
        label.textContent = text;
        cursor.classList.add('is-media');
      } else cursor.classList.add('is-hover');
    });
    on(el, 'mouseleave', () => cursor.classList.remove('is-hover', 'is-media'));
  });
}

/* ---------- Lightbox (gallery images + films) ---------- */
function bindLightbox() {
  const box = document.getElementById('lightbox') as HTMLDialogElement | null;
  if (!box) return;
  const stage = box.querySelector<HTMLElement>('[data-lightbox-stage]')!;
  const cap = box.querySelector<HTMLElement>('[data-lightbox-caption]')!;
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-lightbox]'));
  let index = 0;

  const render = () => {
    const el = items[index];
    if (!el) return;
    const embed = el.dataset.embed;
    const tpl = el.querySelector('template');
    cap.textContent = el.dataset.caption || '';
    if (embed) {
      stage.innerHTML = `<iframe src="${embed}" class="h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${el.dataset.caption || ''}"></iframe>`;
    } else if (tpl) {
      stage.innerHTML = '';
      stage.appendChild(tpl.content.cloneNode(true));
    } else {
      const media = el.querySelector('.scene');
      stage.innerHTML = media ? media.outerHTML : '';
    }
  };
  const open = (i: number) => {
    index = i;
    render();
    box.showModal();
    lenis?.stop();
  };
  const close = () => {
    box.close();
  };
  on(box, 'close', () => {
    stage.innerHTML = '';
    lenis?.start();
  });
  items.forEach((el, i) => on(el, 'click', () => open(i)));
  box.querySelector('[data-lightbox-close]') && on(box.querySelector('[data-lightbox-close]')!, 'click', close);
  box.querySelector('[data-lightbox-prev]') &&
    on(box.querySelector('[data-lightbox-prev]')!, 'click', () => {
      index = (index - 1 + items.length) % items.length;
      render();
    });
  box.querySelector('[data-lightbox-next]') &&
    on(box.querySelector('[data-lightbox-next]')!, 'click', () => {
      index = (index + 1) % items.length;
      render();
    });
  on(box, 'click', (e: MouseEvent) => {
    if (e.target === box) close();
  });
  on(document, 'keydown', (e: KeyboardEvent) => {
    if (!box.open) return;
    if (e.key === 'ArrowRight') box.querySelector<HTMLElement>('[data-lightbox-next]')?.click();
    if (e.key === 'ArrowLeft') box.querySelector<HTMLElement>('[data-lightbox-prev]')?.click();
  });
}

/* ---------- Filter chips (gallery) ---------- */
function bindFilters() {
  document.querySelectorAll<HTMLElement>('[data-filter-group]').forEach((group) => {
    const target = document.querySelector<HTMLElement>(group.dataset.filterGroup!);
    if (!target) return;
    group.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
      on(btn, 'click', () => {
        const f = btn.dataset.filter!;
        group.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        target.querySelectorAll<HTMLElement>('[data-cat]').forEach((item) => {
          const show = f === 'all' || item.dataset.cat === f;
          item.hidden = !show;
        });
        ScrollTrigger.refresh();
      });
    });
  });
}

/* ---------- Multi-step application form ---------- */
function bindSteps() {
  const form = document.querySelector<HTMLFormElement>('form[data-steps]');
  if (!form) return;
  const steps = Array.from(form.querySelectorAll<HTMLFieldSetElement>('[data-step]'));
  const prev = form.querySelector<HTMLButtonElement>('[data-step-prev]')!;
  const next = form.querySelector<HTMLButtonElement>('[data-step-next]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-step-submit]')!;
  const bar = form.querySelector<HTMLElement>('[data-step-bar]');
  const cur = form.querySelector<HTMLElement>('[data-step-current]');
  const err = form.querySelector<HTMLElement>('[data-step-error]');
  const labels = form.querySelectorAll<HTMLElement>('[data-step-label]');
  let i = 0;

  const show = (n: number, focus = true) => {
    i = n;
    steps.forEach((s, k) => (s.hidden = k !== n));
    prev.classList.toggle('invisible', n === 0);
    next.classList.toggle('hidden', n === steps.length - 1);
    submit.classList.toggle('hidden', n !== steps.length - 1);
    if (bar) bar.style.transform = `scaleX(${(n + 1) / steps.length})`;
    if (cur) cur.textContent = String(n + 1);
    labels.forEach((l, k) => l.toggleAttribute('data-active', k === n));
    err?.classList.add('hidden');
    if (focus) {
      const top = form.getBoundingClientRect().top + window.scrollY - 120;
      lenis ? lenis.scrollTo(top) : window.scrollTo({ top, behavior: 'smooth' });
      steps[n].querySelector<HTMLElement>('input:not([type=hidden]),textarea,select')?.focus({ preventScroll: true });
    }
  };
  const valid = () => {
    const fields = Array.from(steps[i].querySelectorAll<HTMLInputElement>('input,textarea,select'));
    const bad = fields.find((f) => !f.checkValidity());
    if (bad) {
      err?.classList.remove('hidden');
      bad.reportValidity();
      return false;
    }
    return true;
  };
  on(next, 'click', () => valid() && show(i + 1));
  on(prev, 'click', () => show(i - 1));
  on(form, 'submit', (e: SubmitEvent) => {
    if (!valid()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  });
  show(0, false);
}

/* ---------- Netlify Forms (AJAX) ---------- */
function bindForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-ajax-form]').forEach((form) => {
    on(form, 'submit', async (e: SubmitEvent) => {
      e.preventDefault();
      if (!form.hasAttribute('data-steps') && !form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const btn = form.querySelector<HTMLButtonElement>('button[type=submit]');
      const label = btn?.querySelector('span');
      const original = label?.textContent;
      if (btn && label) {
        btn.disabled = true;
        label.textContent = btn.dataset.sending || '…';
      }
      form.querySelector('[data-form-error]')?.classList.add('hidden');
      try {
        const res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form) as any).toString(),
        });
        if (!res.ok) throw new Error(String(res.status));
        form.querySelectorAll('[data-form-fields]').forEach((el) => el.classList.add('hidden'));
        const ok = form.querySelector<HTMLElement>('[data-form-success]');
        ok?.classList.remove('hidden');
        ok?.focus();
      } catch {
        form.querySelector('[data-form-error]')?.classList.remove('hidden');
      } finally {
        if (btn && label) {
          btn.disabled = false;
          label.textContent = original || '';
        }
      }
    });
  });
}

document.addEventListener('astro:page-load', () => {
  // Wait for webfonts so headline line-splits are measured correctly.
  document.fonts.ready.then(setup);
});
document.addEventListener('astro:before-swap', teardown);
// Page swaps replace <html> attributes: restore the flags set by the inline head script,
// so the sunrise intro never replays after the visitor has already seen an opening.
document.addEventListener('astro:after-swap', () => {
  root.classList.add('js');
  try {
    if (sessionStorage.getItem('sv-intro')) root.classList.add('intro-seen');
  } catch {}
});
