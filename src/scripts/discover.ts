/**
 * Motion for the long Discover page:
 *   - the river journey: a pinned stage that crossfades scene to scene as you scroll, each
 *     scene drifting forward; owner clips play in the background (slow, muted, looping;
 *     only the clip in view and the next one load); a route map follows the boat, then the walk;
 *   - chapter headers: each chapter's card opens from card size to full width as it arrives;
 *   - the chapter rail: marks the chapter you are in.
 * Reduced motion: none of this runs, and the page is a calm static stack.
 */
import { tapAdvance, pageTop } from './tapscroll';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

let stop: (() => void) | null = null;

function init() {
  stop?.();
  stop = null;
  const rj = document.querySelector<HTMLElement>('[data-rj]');
  if (!rj) return;
  const cleanups: Array<() => void> = [];

  /* ---------- Chapter rail ---------- */
  const rail = document.querySelector<HTMLElement>('[data-rail]');
  if (rail) {
    const links = new Map<string, HTMLElement>();
    rail.querySelectorAll<HTMLElement>('[data-rail-link]').forEach((a) => links.set(a.dataset.railLink!, a));
    const targets = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          links.forEach((a, id) => a.classList.toggle('is-active', id === e.target.id));
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    targets.forEach((t) => io.observe(t));
    cleanups.push(() => io.disconnect());
  }

  if (reduced()) {
    rail?.classList.add('is-on');
    stop = () => cleanups.forEach((f) => f());
    return;
  }

  /* ---------- River journey ---------- */
  rj.classList.add('rj--live');
  const track = rj.querySelector<HTMLElement>('[data-rj-track]')!;
  const beats = [...rj.querySelectorAll<HTMLElement>('[data-rj-beat]')];
  const medias = beats.map((b) => b.querySelector<HTMLElement>('[data-rj-media]')!);
  const caps = beats.map((b) => b.querySelector<HTMLElement>('[data-rj-cap]')!);
  const videos = beats.map((b) => b.querySelector<HTMLVideoElement>('[data-rj-video]'));
  const intro = rj.querySelector<HTMLElement>('[data-rj-intro]')!;
  const map = rj.querySelector<HTMLElement>('[data-rj-map]')!;
  const river = rj.querySelector<SVGPathElement>('[data-rj-river]')!;
  const walk = rj.querySelector<SVGPathElement>('[data-rj-walk]')!;
  const dot = rj.querySelector<SVGGElement>('[data-rj-dot]')!;
  const bar = rj.querySelector<HTMLElement>('[data-rj-bar]')!;
  const riverLen = river.getTotalLength();
  const walkLen = walk.getTotalLength();
  const RIVER_END = 0.55; // share of the route travelled by boat (matches BEATS[].at)
  const n = beats.length;

  /* Owner clips: upright version on portrait screens, square crop on wide ones. Loaded only
     when their beat is near; played only while visible; nothing loads with Save-Data on. */
  const RATE = 0.7;
  const portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const pick = (v: HTMLVideoElement) => (portrait.matches ? v.dataset.tall! : v.dataset.wide!);
  const slow = (v: HTMLVideoElement) => { v.defaultPlaybackRate = RATE; v.playbackRate = RATE; };
  const arm = (v: HTMLVideoElement | null) => {
    if (!v || saveData || v.dataset.armed === pick(v)) return;
    v.dataset.armed = pick(v);
    v.classList.remove('is-playing');
    v.src = v.dataset.armed;
    v.preload = 'auto';
    slow(v);
    v.load();
  };
  for (const v of videos) {
    if (!v) continue;
    const onMeta = () => slow(v);
    const onPlaying = () => v.classList.add('is-playing');
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('playing', onPlaying);
    cleanups.push(() => {
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('playing', onPlaying);
      v.pause();
    });
  }
  const want = new Array<boolean>(videos.length).fill(false);
  const setPlaying = (k: number, on: boolean) => {
    const v = videos[k];
    if (!v || !v.dataset.armed || want[k] === on) return;
    want[k] = on;
    if (on) {
      slow(v);
      v.play().catch(() => { want[k] = false; });
    } else v.pause();
  };
  // turning a tablet or resizing across square swaps every armed clip to the right version
  const onOrient = () => videos.forEach((v, k) => {
    if (v?.dataset.armed) { want[k] = false; v.dataset.armed = ''; arm(v); }
  });
  portrait.addEventListener('change', onOrient);
  cleanups.push(() => portrait.removeEventListener('change', onOrient));

  const placeDot = (at: number) => {
    const p = at <= RIVER_END
      ? river.getPointAtLength((at / RIVER_END) * riverLen)
      : walk.getPointAtLength(((at - RIVER_END) / (1 - RIVER_END)) * walkLen);
    dot.setAttribute('transform', `translate(${p.x} ${p.y})`);
  };

  /* ---------- Chapter cards opening ---------- */
  const heads = [...document.querySelectorAll<HTMLElement>('[data-chapter-head]')].map((h) => ({
    h,
    card: h.querySelector<HTMLElement>('[data-chapter-card]')!,
  }));

  let raf = 0;
  const frame = () => {
    raf = 0;
    const vh = window.innerHeight;

    // river journey
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - vh);
    const p = clamp(-r.top / span);
    const x = p * (n - 0.35); // last scene holds for a moment before the page moves on
    const near = r.top < vh * 2 && r.bottom > -vh;
    const onScreen = r.top < vh && r.bottom > 0;
    const i = Math.min(n - 1, Math.floor(x));
    const local = x - i;
    for (let k = 0; k < n; k++) {
      // a scene is fully shown through its own stretch and fades in over the end of the previous one
      let o = 0;
      if (k === i) o = 1;
      else if (k === i + 1) o = smooth(0.72, 1, local);
      beats[k].style.opacity = String(o);
      beats[k].style.zIndex = String(k);
      const own = clamp(x - k + 0.28, 0, 1.3); // this scene's own progress, for the forward drift
      if (o > 0) medias[k].style.transform = `scale(${1.04 + own * 0.16}) translate3d(0, ${own * -1.5}%, 0)`;
      // caption: rises in, rests, drifts away as the next scene arrives
      const capIn = k === 0 ? smooth(0.3, 0.55, x) : smooth(0.0, 0.25, x - k + 0.28);
      const capOut = 1 - smooth(0.62, 0.9, x - k);
      const co = k === n - 1 ? capIn : capIn * capOut;
      caps[k].style.opacity = String(co);
      caps[k].style.transform = `translate3d(0, ${(1 - capIn) * 28 + (1 - capOut) * -18}px, 0)`;
      // clips: load this scene's and the next one's as the journey comes near; play while shown
      // (the first one starts as the opening title begins to lift)
      const v = videos[k];
      if (v) {
        if (near && k <= i + 1) arm(v);
        setPlaying(k, near && onScreen && o > 0 && (k > 0 || x > 0.04));
      }
    }
    intro.style.opacity = String(1 - smooth(0.06, 0.3, x));
    intro.style.transform = `translate3d(0, ${-smooth(0.06, 0.3, x) * 40}px, 0)`;
    intro.style.visibility = x > 0.32 ? 'hidden' : 'visible';
    map.classList.toggle('is-on', x > 0.25 && p < 0.995);
    const a0 = Number(beats[i].dataset.at || 0);
    const a1 = Number(beats[Math.min(n - 1, i + 1)].dataset.at || a0);
    placeDot(a0 + (a1 - a0) * smooth(0.55, 1, local));
    bar.style.transform = `scaleX(${p})`;
    rail?.classList.toggle('is-on', p > 0.98 || r.bottom < vh);

    // chapter cards: open from a card in the middle of the screen to full width
    for (const { h, card } of heads) {
      const hr = h.getBoundingClientRect();
      if (hr.top > vh * 1.1 || hr.bottom < 0) continue;
      const q = smooth(0, 0.85, 1 - hr.top / vh); // 0 when the header's top is at the bottom of the screen
      card.style.setProperty('--ci', `${(1 - q) * 13}%`);
      card.style.setProperty('--cr', `${(1 - q) * 28}px`);
      card.style.setProperty('--cs', String(1.12 - q * 0.12));
    }
  };
  // Touch screens: a tap glides on to the next scene, resting where its caption is fully shown
  // (the opening title, then each place), and at the end of the journey. Scrolling still works the same.
  cleanups.push(
    tapAdvance(rj, () => {
      const top = pageTop(track);
      const span = Math.max(1, track.offsetHeight - window.innerHeight);
      const xs = beats.map((_, k) => (k === 0 ? 0.6 : k + 0.4));
      return [...xs.map((x) => top + (x / (n - 0.35)) * span), top + span];
    }),
  );

  const req = () => (raf ||= requestAnimationFrame(frame));
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  cleanups.push(() => {
    window.removeEventListener('scroll', req);
    window.removeEventListener('resize', req);
    cancelAnimationFrame(raf);
  });
  frame();

  stop = () => cleanups.forEach((f) => f());
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  stop?.();
  stop = null;
});
