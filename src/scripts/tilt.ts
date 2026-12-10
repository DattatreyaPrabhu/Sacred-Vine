/**
 * 3D tilt for any [data-tilt] element (package cards, info cards, glass panels).
 * The element leans towards the cursor, lifts slightly and a soft glare follows the pointer
 * (CSS vars --gx / --gy, used by .tilt-glare). Eased with a small spring, mouse only,
 * and off for reduced motion. Uses event delegation, so it works across page swaps.
 */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const max = 7; // degrees

type State = { tx: number; ty: number; x: number; y: number; lift: number; tl: number; raf: number };
const states = new WeakMap<HTMLElement, State>();

function step(el: HTMLElement, s: State) {
  s.x += (s.tx - s.x) * 0.12;
  s.y += (s.ty - s.y) * 0.12;
  s.lift += (s.tl - s.lift) * 0.12;
  const k = parseFloat(el.dataset.tilt || '1') || 1;
  el.style.transform = `perspective(1100px) rotateX(${(-s.y * max * k).toFixed(2)}deg) rotateY(${(s.x * max * k).toFixed(2)}deg) translateZ(${(s.lift * 18).toFixed(1)}px)`;
  el.style.setProperty('--gx', `${((s.x + 1) * 50).toFixed(1)}%`);
  el.style.setProperty('--gy', `${((s.y + 1) * 50).toFixed(1)}%`);
  const done = Math.abs(s.tx - s.x) < 0.001 && Math.abs(s.ty - s.y) < 0.001 && Math.abs(s.tl - s.lift) < 0.001;
  if (done) {
    s.raf = 0;
    if (!s.tl) el.style.transform = '';
    return;
  }
  s.raf = requestAnimationFrame(() => step(el, s));
}

function get(el: HTMLElement) {
  let s = states.get(el);
  if (!s) {
    s = { tx: 0, ty: 0, x: 0, y: 0, lift: 0, tl: 0, raf: 0 };
    states.set(el, s);
  }
  return s;
}

document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reduced()) return;
  const el = (e.target as HTMLElement).closest?.<HTMLElement>('[data-tilt]');
  if (!el) return;
  const r = el.getBoundingClientRect();
  const s = get(el);
  s.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
  s.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  s.tl = 1;
  if (!s.raf) s.raf = requestAnimationFrame(() => step(el, s));
});

document.addEventListener(
  'pointerout',
  (e) => {
    const el = (e.target as HTMLElement).closest?.<HTMLElement>('[data-tilt]');
    if (!el || el.contains(e.relatedTarget as Node)) return;
    const s = get(el);
    s.tx = s.ty = s.tl = 0;
    if (!s.raf) s.raf = requestAnimationFrame(() => step(el, s));
  },
  true,
);
