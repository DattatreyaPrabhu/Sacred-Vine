/**
 * The multiverse on the hub: package cards orbit a glowing galaxy core.
 *   - Cards ride a tilted ellipse around the centre, each gently bobbing and swaying, depth
 *     shown by size, blur and brightness. Drag (or swipe) to spin; hover slows the galaxy and
 *     brings the card forward; keyboard focus turns the chosen card to the front.
 *   - The canvas behind draws the galaxy (spiral arms of light around a bright core) and small
 *     hologram squares streaming swiftly along the orbit.
 * Reduced motion: nothing moves; the cards stay a calm grid (verse.css).
 */
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

let stop: (() => void) | null = null;

function init() {
  stop?.();
  stop = null;
  const verse = document.querySelector<HTMLElement>('[data-verse]');
  if (!verse || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  verse.classList.add('verse--live');

  const ring = verse.querySelector<HTMLElement>('[data-verse-ring]')!;
  const slots = [...verse.querySelectorAll<HTMLElement>('[data-verse-slot]')];
  const canvas = verse.querySelector<HTMLCanvasElement>('.verse__space')!;
  const ctx = canvas.getContext('2d')!;
  const n = slots.length;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let rot = 0;
  let vel = 0.16; // radians per second
  let target: number | null = null;
  let hot = -1;
  let dragging = false;
  let lastX = 0;
  let visible = true;
  const off: Array<() => void> = [];
  const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K | string, fn: (e: any) => void, opts?: AddEventListenerOptions) => {
    el.addEventListener(type, fn, opts);
    off.push(() => el.removeEventListener(type, fn, opts));
  };

  /* ---------- Space: galaxy + hologram squares ---------- */
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = r.width;
    H = r.height;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  };
  resize();
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // galaxy: particles on logarithmic spiral arms
  const stars = Array.from({ length: 900 }, () => {
    const arm = Math.floor(rnd() * 3);
    const d = Math.pow(rnd(), 1.6);
    return {
      a: arm * (TAU / 3) + d * 5.2 + (rnd() - 0.5) * 0.7 * (1 - d * 0.5),
      d,
      s: 0.4 + rnd() * 1.4,
      hue: rnd(),
      tw: rnd() * TAU,
    };
  });
  // hologram squares streaming along the orbit
  const holo = Array.from({ length: 90 }, () => ({
    a: rnd() * TAU,
    r: 0.82 + rnd() * 0.42,
    y: (rnd() - 0.5) * 0.5,
    sp: 0.5 + rnd() * 1.4,
    s: 1.5 + rnd() * 3.5,
    c: rnd(),
    ph: rnd() * TAU,
  }));
  // a few drifting background stars
  const far = Array.from({ length: 160 }, () => ({ x: rnd(), y: rnd(), s: 0.3 + rnd() * 1, tw: rnd() * TAU }));

  const geom = () => {
    const ringRect = ring.getBoundingClientRect();
    const canRect = canvas.getBoundingClientRect();
    const cx = ringRect.left + ringRect.width / 2 - canRect.left;
    const cy = ringRect.top + ringRect.height * 0.5 - canRect.top;
    const small = window.innerWidth < 768;
    const rx = small ? window.innerWidth * 0.4 : Math.min(window.innerWidth * 0.36, 560);
    const rz = rx * (small ? 0.75 : 0.62);
    return { cx, cy, rx, rz, tilt: small ? 0.5 : 0.56 };
  };
  let G = geom();

  const drawSpace = (t: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const { cx, cy, rx, rz, tilt } = G;
    ctx.globalCompositeOperation = 'lighter';
    for (const f of far) {
      const tw = 0.4 + 0.6 * Math.sin(t * 1.3 + f.tw) ** 2;
      ctx.fillStyle = `rgba(220,230,255,${0.35 * tw})`;
      ctx.fillRect(f.x * W, f.y * H, f.s, f.s);
    }
    // core glow
    const R = rx * 0.95;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, 'rgba(255,246,225,0.55)');
    g.addColorStop(0.08, 'rgba(210,180,255,0.35)');
    g.addColorStop(0.3, 'rgba(110,90,230,0.14)');
    g.addColorStop(1, 'rgba(40,30,120,0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, tilt * 1.6);
    ctx.translate(-cx, -cy);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();
    ctx.restore();
    // spiral arms (flattened into the orbit's plane)
    const spin = t * 0.05;
    for (const s of stars) {
      const a = s.a + spin * (1.4 - s.d);
      const rr = s.d * R * 0.95;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * tilt * 1.5;
      const tw = 0.55 + 0.45 * Math.sin(t * 2 + s.tw);
      const col = s.hue < 0.45 ? '200,180,255' : s.hue < 0.75 ? '170,220,255' : '255,225,170';
      ctx.fillStyle = `rgba(${col},${(1 - s.d * 0.7) * 0.8 * tw})`;
      ctx.fillRect(x, y, s.s, s.s);
    }
    // hologram squares rushing along the orbit, flickering
    for (const h of holo) {
      const a = h.a + t * h.sp * 0.6 + rot * 0.8;
      const x = cx + Math.sin(a) * rx * h.r;
      const z = Math.cos(a);
      const y = cy + z * rz * tilt * h.r + h.y * rz * 0.6;
      const flick = Math.sin(t * 9 + h.ph) > -0.2 ? 1 : 0.2;
      const depth = 0.45 + (z + 1) * 0.3;
      const col = h.c < 0.5 ? '150,225,255' : h.c < 0.8 ? '190,150,255' : '255,220,150';
      const sz = h.s * depth;
      // a short trail behind each square
      ctx.fillStyle = `rgba(${col},${0.12 * flick})`;
      const tx = Math.cos(a) * rx * h.r * 0.05;
      ctx.fillRect(x - tx - sz / 2, y - sz / 2, sz, sz);
      ctx.strokeStyle = `rgba(${col},${0.85 * flick * depth})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - sz / 2, y - sz / 2, sz, sz);
      ctx.fillStyle = `rgba(${col},${0.35 * flick * depth})`;
      ctx.fillRect(x - sz / 4, y - sz / 4, sz / 2, sz / 2);
    }
    // the orbit itself: a faint ring of light
    ctx.strokeStyle = 'rgba(170,210,255,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + rz * 0.02, rx, rz * tilt, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,160,255,0.08)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.18, rz * tilt * 1.18, 0, 0, TAU);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  };

  /* ---------- The orbit ---------- */
  const place = (t: number) => {
    const { rx, rz, tilt } = G;
    slots.forEach((slot, i) => {
      const a = rot + (i / n) * TAU;
      const x = Math.sin(a) * rx;
      const z = Math.cos(a) * rz; // + towards the viewer
      const bob = Math.sin(t * 0.9 + i * 1.7) * 10;
      const y = z * tilt + bob - 10;
      const front = (Math.cos(a) + 1) / 2; // 0 back … 1 front
      const ry = -Math.sin(a) * 28; // turn slightly to follow the curve
      const rz2 = Math.sin(t * 0.6 + i) * 3;
      slot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz2.toFixed(2)}deg)`;
      slot.style.zIndex = String(Math.round(front * 100) + (i === hot ? 200 : 0));
      const dim = 0.45 + front * 0.6;
      const blur = (1 - front) * 2.2;
      slot.style.filter = `brightness(${dim.toFixed(2)}) blur(${blur.toFixed(1)}px)`;
      slot.style.opacity = String(0.35 + front * 0.65);
    });
  };

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    if (target !== null) {
      const d = ((target - rot + Math.PI) % TAU + TAU) % TAU - Math.PI;
      rot += d * Math.min(1, dt * 5);
      if (Math.abs(d) < 0.002) target = null;
    } else if (!dragging) {
      const want = hot >= 0 ? 0.02 : 0.16;
      vel += (want - vel) * Math.min(1, dt * 2.5);
      rot += vel * dt;
    }
    place(t);
    drawSpace(t);
  };
  raf = requestAnimationFrame(frame);

  /* ---------- Interaction ---------- */
  slots.forEach((slot, i) => {
    const a = slot.querySelector('a')!;
    if (fine) {
      on(slot, 'mouseenter', () => { hot = i; slot.classList.add('is-hot'); });
      on(slot, 'mouseleave', () => { if (hot === i) hot = -1; slot.classList.remove('is-hot'); });
    }
    // keyboard: bring the focused world to the front
    on(a, 'focus', () => {
      target = -(i / n) * TAU;
      hot = i;
      slot.classList.add('is-hot');
    });
    on(a, 'blur', () => { hot = -1; slot.classList.remove('is-hot'); });
  });

  let moved = 0;
  on(ring, 'pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = true;
    moved = 0;
    delete verse.dataset.dragged;
    lastX = e.clientX;
    target = null;
  });
  on(window, 'pointermove', (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    if (moved > 6) {
      ring.classList.add('is-dragging');
      verse.dataset.dragged = '1'; // voyage.ts ignores the click that ends a drag
    }
    const step = dx / Math.max(200, G.rx * 1.6);
    rot += step;
    vel = clamp(step * 60, -2, 2);
  });
  on(window, 'pointerup', () => {
    dragging = false;
    ring.classList.remove('is-dragging');
  });
  // a drag is not a click
  on(ring, 'click', (e: MouseEvent) => {
    if (moved > 6) {
      e.preventDefault();
      e.stopPropagation();
    }
    moved = 0;
  }, { capture: true });

  on(window, 'resize', () => {
    resize();
    G = geom();
  });
  on(window, 'scroll', () => (G = geom()), { passive: true });
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '100px' });
  io.observe(verse);

  stop = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    off.forEach((f) => f());
  };
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  stop?.();
  stop = null;
});
