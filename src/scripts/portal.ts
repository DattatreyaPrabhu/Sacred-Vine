/**
 * Portal transition from the hub into a page.
 *
 * Leaving (on the hub): the chosen panel glows, comes forward and expands to fill the screen
 * while the cosmic room dissolves; a golden bloom rises; then the page is loaded.
 * Arriving (on the new page): the same full-screen image and bloom are put back before the
 * first paint, then dissolve outwards to reveal the rainforest page underneath.
 *
 * Any link with [data-portal] gets this. The image that grows is the link's [data-portal-frame]
 * (or a hub panel frame); the element marked chosen is its [data-portal-slot] (or hub slot).
 * data-portal="warp" adds streaks of light rushing past, for the featured journeys.
 * Modifier-clicks, middle-clicks and reduced motion fall back to ordinary navigation.
 */
import { navigate } from 'astro:transitions/client';

const KEY = 'sv-portal';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let busy = false;

function buildOverlay(src: string, pos: string, warp = false) {
  const el = document.createElement('div');
  el.className = 'portal' + (warp ? ' portal--warp' : '');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="portal__veil"></div>${warp ? '<div class="portal__warp"></div>' : ''}<div class="portal__win"><img alt="" src="${src}" style="object-position:${pos}"><span class="portal__edge"></span></div><div class="portal__bloom"></div><div class="portal__dust"></div>`;
  document.body.appendChild(el);
  return el;
}

function leave(link: HTMLAnchorElement) {
  const slot = link.closest<HTMLElement>('[data-portal-slot], .hub-slot');
  const frame = link.querySelector<HTMLElement>('[data-portal-frame], .hub-panel__frame') || link;
  const img = frame.querySelector<HTMLImageElement>('img[data-portal-img]') || frame.querySelector('img');
  const src = img ? img.currentSrc || img.src : '';
  const pos = img ? img.style.objectPosition || getComputedStyle(img).objectPosition : '50% 50%';
  // a hidden frame (e.g. the retreat list's thumbnail on wide screens): open from the link itself
  const fr = frame.getBoundingClientRect();
  const r = fr.width && fr.height ? fr : link.getBoundingClientRect();
  const radius = getComputedStyle(frame).borderRadius || '14px';
  const warp = link.dataset.portal === 'warp';

  busy = true;
  slot?.classList.add('is-chosen');
  document.documentElement.classList.add('is-portaling');
  (window as any).svLenis?.stop();

  const overlay = buildOverlay(src, pos, warp);
  const win = overlay.querySelector<HTMLElement>('.portal__win')!;
  const bloom = overlay.querySelector<HTMLElement>('.portal__bloom')!;
  const veil = overlay.querySelector<HTMLElement>('.portal__veil')!;
  Object.assign(win.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: radius });
  // the page behind dissolves into the dark (on the hub this matches the cosmos fading)
  veil.animate([{ opacity: 0 }, { opacity: 0.92 }], { duration: 900, delay: 120, easing: 'ease-in', fill: 'forwards' });
  if (warp) {
    const streaks = overlay.querySelector<HTMLElement>('.portal__warp')!;
    streaks.animate(
      [
        { opacity: 0, transform: 'scale(0.35) rotate(0deg)' },
        { opacity: 1, transform: 'scale(1.1) rotate(8deg)', offset: 0.55 },
        { opacity: 0.85, transform: 'scale(2.6) rotate(14deg)' },
      ],
      { duration: 1500, delay: 120, easing: 'cubic-bezier(0.5,0,0.2,1)', fill: 'forwards' },
    );
  }

  const ease = 'cubic-bezier(0.76, 0, 0.24, 1)';
  // 1. highlight and lift towards the camera
  win.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: 320, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' });
  // 2. expand to fill the screen
  const grow = win.animate(
    [
      { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: radius },
      { left: '0px', top: '0px', width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: '0px' },
    ],
    { duration: warp ? 1300 : 1050, delay: warp ? 380 : 220, easing: ease, fill: 'forwards' },
  );
  // 3. golden bloom as we pass through
  bloom.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 520, delay: warp ? 1150 : 820, easing: 'ease-in', fill: 'forwards' });

  grow.finished.then(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ src, pos, warp, at: Date.now() }));
    } catch {}
    setTimeout(() => {
      navigate(link.href).catch(() => (location.href = link.href));
    }, 90);
  });
}

function arrive() {
  let data: { src: string; pos: string; warp?: boolean; at: number } | null = null;
  try {
    data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    sessionStorage.removeItem(KEY);
  } catch {}
  document.documentElement.classList.remove('is-portaling');
  busy = false;
  if (!data || Date.now() - data.at > 6000 || reduced()) return;

  const overlay = buildOverlay(data.src, data.pos, data.warp);
  overlay.classList.add('portal--arrive');
  const veil = overlay.querySelector<HTMLElement>('.portal__veil')!;
  veil.animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
  overlay.querySelector<HTMLElement>('.portal__warp')?.animate(
    [{ opacity: 0.85, transform: 'scale(2.6) rotate(14deg)' }, { opacity: 0, transform: 'scale(4) rotate(20deg)' }],
    { duration: 1300, easing: 'ease-out', fill: 'forwards' },
  );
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
