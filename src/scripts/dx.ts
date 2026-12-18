/** Discover chapters in the Editorial Index style (owner, 2026-12-18). */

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
