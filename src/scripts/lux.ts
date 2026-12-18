/**
 * Editorial Index effects (owner, 2026-12-18), on the Retreats, package, Good to know and booking pages, and the Discover chapters in this style (every .lx block on a page).
 * Photos unveil like a curtain as they come into view; the hairlines under rows draw across.
 * Both are one-shot and skipped with reduced motion (the CSS shows everything at once then).
 */
function bindLux() {
  const roots = [...document.querySelectorAll('.lx')];
  if (!roots.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els = roots.flatMap((root) => [...root.querySelectorAll<HTMLElement>('[data-lx-unveil], [data-lx-line]')]);
  if (still || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  els.forEach((el) => io.observe(el));
  document.addEventListener('astro:before-swap', () => io.disconnect(), { once: true });
}
document.addEventListener('astro:page-load', bindLux);
