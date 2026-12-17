/**
 * Accommodation showcase motion (src/sections/Accommodation.astro, styles in showcase.css).
 *   - The film opens from a 2.39:1 letterbox to full bleed as you scroll in, settling from a
 *     slight zoom. The owner's main hall film plays full length, muted, and loops through a
 *     soft dip to warm black (its first and last shots differ). Timecode + progress line.
 *     The film loads only as the section comes near (1080p from 1000px wide, 720p on phones,
 *     nothing with Save-Data) and plays only while visible.
 *   - Photo spreads: each shot opens with a clip-and-settle when it comes into view, catches
 *     one pass of warm light, then drifts gently with the scroll.
 * Reduced motion: everything rests; the film waits for its Play button.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const mmss = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const DIP = 0.7; // seconds of the dip to warm black at each end of the loop

let stop: (() => void) | null = null;

function init() {
  stop?.();
  stop = null;
  const root = document.querySelector<HTMLElement>('[data-sx]');
  if (!root) return;
  const cleanups: Array<() => void> = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

  /* ---------- The film ---------- */
  const film = root.querySelector<HTMLElement>('[data-sx-film]')!;
  const frame = root.querySelector<HTMLElement>('[data-sx-frame]')!;
  const video = root.querySelector<HTMLVideoElement>('[data-sx-video]')!;
  const dip = root.querySelector<HTMLElement>('[data-sx-dip]')!;
  const bar = root.querySelector<HTMLElement>('[data-sx-bar]')!;
  const tc = root.querySelector<HTMLElement>('[data-sx-tc]')!;
  const dur = root.querySelector<HTMLElement>('[data-sx-dur]')!;
  const play = root.querySelector<HTMLButtonElement>('[data-sx-play]')!;

  const load = () => {
    if (video.dataset.armed) return;
    const big = window.innerWidth >= 1000; // laptops, desktops, tablets on their side: 1080p; phones: 720p
    video.dataset.armed = big ? video.dataset.hd! : video.dataset.sd!;
    video.src = video.dataset.armed;
    video.preload = 'auto';
    video.load();
  };

  let tick = 0;
  const loopFrame = () => {
    tick = 0;
    const d = video.duration;
    if (d && isFinite(d)) {
      const t = video.currentTime;
      const o = t > d - DIP ? (t - (d - DIP)) / DIP : t < DIP ? 1 - t / DIP : 0;
      dip.style.opacity = String(clamp(o) * 0.92);
      bar.style.transform = `scaleX(${clamp(t / d)})`;
      tc.textContent = mmss(t);
    }
    if (!video.paused) tick = requestAnimationFrame(loopFrame);
  };
  const onPlaying = () => {
    video.classList.add('is-playing');
    play.hidden = true;
    if (!tick) tick = requestAnimationFrame(loopFrame);
  };
  const onMeta = () => { dur.textContent = mmss(video.duration); };
  video.addEventListener('playing', onPlaying);
  video.addEventListener('loadedmetadata', onMeta);
  cleanups.push(() => {
    video.removeEventListener('playing', onPlaying);
    video.removeEventListener('loadedmetadata', onMeta);
    cancelAnimationFrame(tick);
    video.pause();
  });

  let wantPlay = false;
  const tryPlay = () => {
    load();
    video.play().catch(() => { play.hidden = false; });
  };
  const onPlayClick = () => { wantPlay = true; tryPlay(); };
  play.addEventListener('click', onPlayClick);
  cleanups.push(() => play.removeEventListener('click', onPlayClick));

  if (reduced || saveData) {
    play.hidden = false; // the film waits to be asked for
  } else {
    const near = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && load(), { rootMargin: '80% 0px' });
    near.observe(film);
    const seen = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) tryPlay();
          else if (!video.paused) video.pause();
        }
      },
      { threshold: 0.2 },
    );
    seen.observe(film);
    cleanups.push(() => { near.disconnect(); seen.disconnect(); });
  }
  // with reduced motion, a film started by the visitor still pauses when scrolled away
  if (reduced || saveData) {
    const seen = new IntersectionObserver((es) => {
      for (const e of es) if (!e.isIntersecting && !video.paused) video.pause();
      else if (e.isIntersecting && wantPlay && video.paused) tryPlay();
    }, { threshold: 0.2 });
    seen.observe(film);
    cleanups.push(() => seen.disconnect());
  }

  if (reduced) {
    stop = () => cleanups.forEach((f) => f());
    return;
  }

  /* ---------- Live: letterbox opening, shot reveals, drift ---------- */
  root.classList.add('sx--live');
  cleanups.push(() => root.classList.remove('sx--live'));

  const shots = [...root.querySelectorAll<HTMLElement>('[data-sx-shot]')];
  const imgs = shots.map((s) => s.querySelector<HTMLElement>('[data-sx-img]')!);
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { threshold: 0.22, rootMargin: '0px 0px -6% 0px' },
  );
  shots.forEach((s) => io.observe(s));
  cleanups.push(() => io.disconnect());

  let raf = 0;
  const frameFn = () => {
    raf = 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // film: letterbox → full bleed over the last screen before it fills the view
    const r = film.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh) {
      const q = ease(clamp(1 - r.top / (vh * 0.9)));
      const lbFull = Math.max(0, (vh - vw / 2.39) / 2 / vh) * 100; // 2.39:1 bars, as a % of the height
      frame.style.setProperty('--lb', `${(lbFull * (1 - q)).toFixed(2)}%`);
      frame.style.setProperty('--side', `${(5 * (1 - q)).toFixed(2)}%`);
      frame.style.setProperty('--r', `${(16 * (1 - q)).toFixed(1)}px`);
      frame.style.setProperty('--fs', (1.12 - 0.12 * q).toFixed(4));
    }

    // shots: a gentle drift against the scroll
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i].getBoundingClientRect();
      if (b.bottom < -vh * 0.2 || b.top > vh * 1.2) continue;
      const k = ((b.top + b.height / 2) - vh / 2) / vh; // -1 … 1 across the screen
      imgs[i].style.setProperty('--py', `${(clamp(k, -1, 1) * -4).toFixed(2)}%`);
    }
  };
  const req = () => (raf ||= requestAnimationFrame(frameFn));
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  cleanups.push(() => {
    window.removeEventListener('scroll', req);
    window.removeEventListener('resize', req);
    cancelAnimationFrame(raf);
  });
  frameFn();

  stop = () => cleanups.forEach((f) => f());
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  stop?.();
  stop = null;
});
