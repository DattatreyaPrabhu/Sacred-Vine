/**
 * Tap to move on (owner, 2026-12-18): on touch screens, a tap on a scroll-driven stage glides the
 * page to the stage's next resting point, so the animation plays exactly as it does when you scroll.
 * Scrolling with the thumb still works as before; touching the screen during a glide stops it.
 * Used by the home intro (immersive.ts) and the river journey on Discover (discover.ts).
 */
type Lenis = { scrollTo: (y: number, o: object) => void; stop: () => void; start: () => void } | null;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const IGNORE = 'a, button, input, select, textarea, label, video, [data-no-tap]';

/**
 * @param area   the element whose taps move the stage on
 * @param stops  absolute scroll positions (px) of the resting points, in order
 */
export function tapAdvance(area: HTMLElement, stops: () => number[]): () => void {
  let downX = 0, downY = 0, downAt = 0, touch = false;
  let gliding = false, endTimer = 0;
  const lenis = () => (window as any).svLenis as Lenis;

  const halt = () => {
    if (!gliding) return;
    gliding = false;
    clearTimeout(endTimer);
    const l = lenis();
    if (l) { l.stop(); l.start(); }
  };

  const glide = (y: number) => {
    const vh = window.innerHeight;
    const dist = Math.abs(y - window.scrollY);
    const duration = Math.min(3.2, Math.max(1.5, 1.2 + (dist / vh) * 0.45));
    gliding = true;
    clearTimeout(endTimer);
    endTimer = window.setTimeout(() => (gliding = false), duration * 1000 + 100);
    const l = lenis();
    if (l) l.scrollTo(y, { duration, easing: easeInOut, force: true });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const onDown = (e: PointerEvent) => {
    touch = e.pointerType === 'touch';
    if (!touch) return;
    halt(); // a new touch takes over from a glide in progress
    downX = e.clientX;
    downY = e.clientY;
    downAt = performance.now();
  };
  const onUp = (e: PointerEvent) => {
    if (!touch || e.pointerType !== 'touch') return;
    touch = false;
    if (performance.now() - downAt > 600) return; // a press, not a tap
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 12) return; // a swipe
    if ((e.target as HTMLElement).closest?.(IGNORE)) return;
    const y = window.scrollY;
    const next = stops().find((s) => s > y + 6);
    if (next !== undefined) glide(next);
  };
  const onCancel = () => (touch = false);

  area.addEventListener('pointerdown', onDown, { passive: true });
  area.addEventListener('pointerup', onUp, { passive: true });
  area.addEventListener('pointercancel', onCancel, { passive: true });
  return () => {
    halt();
    area.removeEventListener('pointerdown', onDown);
    area.removeEventListener('pointerup', onUp);
    area.removeEventListener('pointercancel', onCancel);
  };
}

/** Absolute page offset of an element's top. */
export const pageTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
