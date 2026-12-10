/**
 * Portal transition from the hub into a page.
 *
 * Leaving (on the hub): the chosen panel glows, comes forward and expands to fill the screen
 * while the cosmic room dissolves; a golden bloom rises; then the page is loaded.
 * Arriving (on the new page): the same full-screen image and bloom are put back before the
 * first paint, then dissolve outwards to reveal the rainforest page underneath.
 *
 * Any link with [data-portal] gets this. Modifier-clicks, middle-clicks and reduced motion
 * fall back to ordinary navigation.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-portal';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let busy = false;

function buildOverlay(src: string, pos: string) {
  const el = document.createElement('div');
  el.className = 'portal';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="portal__win"><img alt="" src="${src}" style="object-position:${pos}"><span class="portal__edge"></span></div><div class="portal__bloom"></div><div class="portal__dust"></div>`;
  document.body.appendChild(el);
  return el;
}

function leave(link: HTMLAnchorElement) {
  const slot = link.closest<HTMLElement>('.hub-slot');
  const frame = link.querySelector<HTMLElement>('.hub-panel__frame') || link;
  const img = frame.querySelector('img');
  const src = img ? img.currentSrc || img.src : '';
  const pos = img?.style.objectPosition || '50% 50%';
  const r = frame.getBoundingClientRect();

  busy = true;
  slot?.classList.add('is-chosen');
  document.documentElement.classList.add('is-portaling');
  (window as any).svLenis?.stop();

  const overlay = buildOverlay(src, pos);
  const win = overlay.querySelector<HTMLElement>('.portal__win')!;
  const bloom = overlay.querySelector<HTMLElement>('.portal__bloom')!;
  Object.assign(win.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

  const ease = 'cubic-bezier(0.76, 0, 0.24, 1)';
  // 1. highlight and lift towards the camera
  win.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: 320, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' });
  // 2. expand to fill the screen
  const grow = win.animate(
    [
      { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: '14px' },
      { left: '0px', top: '0px', width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: '0px' },
    ],
    { duration: 1050, delay: 220, easing: ease, fill: 'forwards' },
  );
  // 3. golden bloom as we pass through
  bloom.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 520, delay: 820, easing: 'ease-in', fill: 'forwards' });

  grow.finished.then(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ src, pos, at: Date.now() }));
    } catch {}
    setTimeout(() => {
      navigate(link.href).catch(() => (location.href = link.href));
    }, 90);
  });
}

function arrive() {
  let data: { src: string; pos: string; at: number } | null = null;
  try {
    data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    sessionStorage.removeItem(KEY);
  } catch {}
  document.documentElement.classList.remove('is-portaling');
  busy = false;
  if (!data || Date.now() - data.at > 6000 || reduced()) return;

  const overlay = buildOverlay(data.src, data.pos);
  overlay.classList.add('portal--arrive');
  const win = overlay.querySelector<HTMLElement>('.portal__win')!;
  const bloom = overlay.querySelector<HTMLElement>('.portal__bloom')!;
  const dust = overlay.querySelector<HTMLElement>('.portal__dust')!;
  Object.assign(win.style, { left: '0px', top: '0px', width: '100%', height: '100%', borderRadius: '0px' });
  bloom.style.opacity = '0.85';

  bloom.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'forwards' });
  dust.animate([{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 1800, easing: 'ease-out', fill: 'forwards' });
  const out = win.animate(
    [
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0px) brightness(1.25)' },
      { opacity: 0, transform: 'scale(1.14)', filter: 'blur(14px) brightness(1.6)' },
    ],
    { duration: 1500, delay: 150, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' },
  );
  out.finished.then(() => overlay.remove());
}

document.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[data-portal]');
  if (!link || busy || reduced()) return;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  e.stopPropagation(); // keep Astro's router from also handling this click
  leave(link);
}, true);

document.addEventListener('astro:after-swap', arrive);
// Leaving the page another way (back button etc.) must never leave the hub dissolved.
document.addEventListener('astro:page-load', () => {
  if (!sessionStorage.getItem(KEY)) {
    document.documentElement.classList.remove('is-portaling');
    busy = false;
  }
});
