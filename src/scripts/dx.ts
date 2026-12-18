/**
 * Discover chapters in the Editorial Index style (owner, 2026-12-18).
 * What your days hold: hovering a row shows its photo in a frame that follows the cursor,
 * like the retreat list on /retreats. Fine pointers only; phones keep the thumbnail in each row.
 */
export function bindDayIndex() {
  const list = document.querySelector<HTMLElement>('[data-dx-index]');
  const float = list?.querySelector<HTMLElement>('[data-dx-float]');
  if (!list || !float) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const img = float.querySelector('img')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
  const tick = () => {
    x += (tx - x) * (still ? 1 : 0.14);
    y += (ty - y) * (still ? 1 : 0.14);
    float.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    raf = on || Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };
  const move = (e: PointerEvent) => {
    const r = list.getBoundingClientRect();
    tx = e.clientX - r.left - float.offsetWidth / 2;
    ty = e.clientY - r.top - float.offsetHeight * 0.55;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  list.querySelectorAll<HTMLElement>('[data-dx-img]').forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (img.getAttribute('src') !== row.dataset.dxImg) img.src = row.dataset.dxImg!;
      list.querySelectorAll('.is-hover').forEach((r) => r.classList.remove('is-hover'));
      row.classList.add('is-hover');
      if (!on) { move(e); x = tx; y = ty; }
      on = true;
      float.classList.add('is-on');
    });
  });
  list.addEventListener('pointermove', move);
  list.addEventListener('pointerleave', () => {
    on = false;
    float.classList.remove('is-on');
    list.querySelectorAll('.is-hover').forEach((r) => r.classList.remove('is-hover'));
  });
}

/** FAQ: the contents list marks the topic in view. */
export function bindFaqToc() {
  const toc = document.querySelector<HTMLElement>('[data-dx-toc]');
  if (!toc || !('IntersectionObserver' in window)) return;
  const links = [...toc.querySelectorAll<HTMLAnchorElement>('[data-dx-toc-link]')];
  const set = (id: string) => links.forEach((a) => a.classList.toggle('is-on', a.dataset.dxTocLink === id));
  set(links[0]?.dataset.dxTocLink || '');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) set((e.target as HTMLElement).id);
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  links.forEach((a) => {
    const g = document.getElementById(a.dataset.dxTocLink!);
    if (g) io.observe(g);
  });
  document.addEventListener('astro:before-swap', () => io.disconnect(), { once: true });
}
