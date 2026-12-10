/**
 * Navigation hub: floating 3D image panels in a cosmic room.
 *
 * - Each panel floats gently at its own depth and drifts with the cursor (nearer = more).
 * - Magnetic hover: the panel scales up (~1.05), comes towards the viewer, tilts with the
 *   cursor, glows; nearby panels drift away to give it room. All eased, never sudden.
 * - Canvas behind: twinkling stars and slowly turning violet/golden orbital lines with
 *   small travelling lights.
 * - Featured card (Retreat & Experiences): its own 3D canvas (a turning double helix of light,
 *   like the vine, inside a slow star tunnel), a cursor tilt, and depth layers that each move
 *   by their own amount (data-depth).
 * - Arriving at /#hub (e.g. from the "All destinations" button) jumps straight here.
 * The click → portal transition lives in src/scripts/portal.ts.
 */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

let teardownFn: (() => void) | null = null;

function jumpToHubIfAsked() {
  if (location.hash !== '#hub') return;
  const hub = document.getElementById('hub');
  if (!hub) return;
  // app.ts resets scroll on page load (after fonts are ready); jump after that.
  // Use an absolute position: on a fresh load the smooth scroller's own position can be stale.
  const go = () => {
    const y = hub.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, y);
    (window as any).svLenis?.scrollTo(y, { immediate: true, force: true });
  };
  document.fonts.ready.then(() => {
    setTimeout(go, 80);
    setTimeout(go, 450); // again once late layout (pinned intro height, images) has settled
  });
}

type Panel = {
  slot: HTMLElement;
  link: HTMLAnchorElement;
  z: number;
  i: number;
  cx: number; cy: number; // centre within the hub, px
  lx: number; ly: number; // pointer position over the panel, -1..1
  c: { x: number; y: number; z: number; rx: number; ry: number; s: number; o: number };
};

function init() {
  const hub = document.getElementById('hub');
  if (!hub) return;
  jumpToHubIfAsked();
  if (reduced) return;
  hub.classList.add('hub-live');

  const field = hub.querySelector<HTMLElement>('.hub-field')!;
  const canvas = hub.querySelector<HTMLCanvasElement>('.hub-canvas')!;
  const featureTeardown = startFeature(hub);
  const ctx = canvas.getContext('2d')!;
  const desktop = () => window.innerWidth >= 900;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const panels: Panel[] = [...hub.querySelectorAll<HTMLElement>('.hub-slot')].map((slot, i) => ({
    slot,
    link: slot.querySelector('a')!,
    z: parseFloat(getComputedStyle(slot).getPropertyValue('--z')) || 0,
    i,
    cx: 0, cy: 0, lx: 0, ly: 0,
    c: { x: 0, y: 0, z: -600, rx: 0, ry: 0, s: 0.9, o: 0 },
  }));

  let w = 0, h = 0, raf = 0, running = false, seenAt = 0;
  let mx = 0, my = 0, mxs = 0, mys = 0;
  let hot = -1;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const t0 = performance.now();

  // Stars in three depth layers
  let seed = 11;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const stars = Array.from({ length: 260 }, () => ({
    x: rnd(), y: rnd() * 0.8, r: 0.3 + Math.pow(rnd(), 3) * 1.4, ph: rnd() * 6.28, d: 0.25 + rnd() * 0.75, v: rnd() < 0.25,
  }));
  // Orbital lines: tilted rings around the central beam
  const rings = [
    { r: 0.34, tilt: 1.25, roll: 0.12, sp: 0.05, col: '160,140,255', a: 0.32, orbs: 2 },
    { r: 0.46, tilt: 1.32, roll: -0.08, sp: -0.035, col: '242,214,151', a: 0.28, orbs: 3 },
    { r: 0.6, tilt: 1.2, roll: 0.2, sp: 0.025, col: '160,140,255', a: 0.18, orbs: 2 },
    { r: 0.25, tilt: 1.38, roll: -0.18, sp: -0.06, col: '242,214,151', a: 0.22, orbs: 1 },
  ];

  const layout = () => {
    const r = field.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of panels) {
      if (desktop()) {
        const cs = getComputedStyle(p.slot);
        p.cx = (parseFloat(cs.getPropertyValue('--x')) / 100) * w;
        p.cy = (parseFloat(cs.getPropertyValue('--y')) / 100) * h;
      } else {
        const pr = p.slot.getBoundingClientRect();
        p.cx = pr.left + pr.width / 2 - r.left;
        p.cy = pr.top + pr.height / 2 - r.top;
      }
    }
  };

  const drawRoom = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    // stars
    for (const s of stars) {
      const a = (0.3 + Math.sin(t * 1.1 + s.ph) * 0.3) * s.d + 0.1;
      ctx.fillStyle = s.v ? `rgba(190,175,255,${a})` : `rgba(255,240,215,${a})`;
      ctx.fillRect(s.x * w - mxs * 18 * s.d, s.y * h - mys * 12 * s.d, s.r, s.r);
    }
    // orbital lines
    const cx = w / 2 - mxs * 20, cy = h * 0.52 - mys * 12;
    const R = Math.min(w, h * 1.6);
    ctx.globalCompositeOperation = 'lighter';
    for (const ring of rings) {
      const rot = t * ring.sp;
      const cosT = Math.cos(ring.tilt + mys * 0.05), sinT = Math.sin(ring.tilt + mys * 0.05);
      const cosR = Math.cos(ring.roll + mxs * 0.04), sinR = Math.sin(ring.roll + mxs * 0.04);
      const proj = (ang: number) => {
        let x = Math.cos(ang) * ring.r * R, y = 0, z = Math.sin(ang) * ring.r * R;
        // tilt around X, then roll around Z
        const y1 = y * cosT - z * sinT, z1 = y * sinT + z * cosT;
        const x2 = x * cosR - y1 * sinR, y2 = x * sinR + y1 * cosR;
        return { x: cx + x2, y: cy + y2, z: z1 };
      };
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= 160; k++) {
        const q = proj((k / 160) * Math.PI * 2);
        k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      const grad = ctx.createLinearGradient(cx - ring.r * R, 0, cx + ring.r * R, 0);
      grad.addColorStop(0, `rgba(${ring.col},0)`);
      grad.addColorStop(0.5, `rgba(${ring.col},${ring.a})`);
      grad.addColorStop(1, `rgba(${ring.col},0)`);
      ctx.strokeStyle = grad;
      ctx.stroke();
      // travelling lights on the ring
      for (let o = 0; o < ring.orbs; o++) {
        const q = proj(rot + (o / ring.orbs) * Math.PI * 2);
        const near = clamp(0.5 + q.z / (ring.r * R * 2));
        const rad = 2 + near * 5;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 4);
        g.addColorStop(0, `rgba(255,240,201,${0.5 + near * 0.5})`);
        g.addColorStop(0.25, `rgba(${ring.col},${0.35 * (0.4 + near)})`);
        g.addColorStop(1, `rgba(${ring.col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, rad * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    mxs += (mx - mxs) * 0.06;
    mys += (my - mys) * 0.06;
    drawRoom(t);

    const big = desktop();
    const since = (now - seenAt) / 1000;
    const hp = hot >= 0 ? panels[hot] : null;
    for (const p of panels) {
      const depth = big ? (p.z + 120) / 160 : 0.5; // 0 (far) … ~1 (near)
      const enter = clamp((since - p.i * 0.09) / 1.3);
      const e = 1 - Math.pow(1 - enter, 3);
      let x = -mxs * (10 + depth * 26);
      let y = -mys * (6 + depth * 16) + Math.sin(t * 0.55 + p.i * 1.3) * (big ? 7 : 4);
      let z = (big ? p.z : 0) - (1 - e) * 700;
      let rx = mys * 3 + Math.sin(t * 0.4 + p.i) * 1.2;
      let ry = -mxs * 5 + Math.cos(t * 0.35 + p.i) * 1.5;
      let s = 1;
      let o = e;
      if (hp === p) {
        s = 1.055;
        z += 90;
        rx += -p.ly * 9;
        ry += p.lx * 11;
      } else if (hp && big) {
        // make room: drift away from the hovered panel
        const dx = p.cx - hp.cx, dy = p.cy - hp.cy;
        const dist = Math.hypot(dx, dy) || 1;
        const push = 34 * Math.exp(-dist / 380);
        x += (dx / dist) * push;
        y += (dy / dist) * push;
        z -= 20;
        s = 0.985;
        o = e * 0.78;
      }
      const c = p.c;
      const k = 0.085;
      c.x = lerp(c.x, x, k); c.y = lerp(c.y, y, k); c.z = lerp(c.z, z, k);
      c.rx = lerp(c.rx, rx, k); c.ry = lerp(c.ry, ry, k); c.s = lerp(c.s, s, k); c.o = lerp(c.o, o, 0.1);
      const centre = big ? 'translate(-50%, -50%) ' : '';
      p.slot.style.transform = `${centre}perspective(1300px) translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, ${c.z.toFixed(1)}px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${c.s.toFixed(4)})`;
      p.slot.style.opacity = c.o.toFixed(3);
      p.slot.style.zIndex = String(hp === p ? 50 : 10 + Math.round(p.z / 10));
    }
  };

  /* ----- events ----- */
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = hub.getBoundingClientRect();
    mx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    my = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
  };
  const listeners: Array<[EventTarget, string, EventListener]> = [];
  const on = (el: EventTarget, type: string, fn: EventListener) => {
    el.addEventListener(type, fn);
    listeners.push([el, type, fn]);
  };
  panels.forEach((p, i) => {
    if (fine) {
      on(p.link, 'pointerenter', () => { hot = i; p.slot.classList.add('is-hot'); });
      on(p.link, 'pointerleave', () => {
        if (hot === i) hot = -1;
        p.lx = p.ly = 0;
        p.slot.classList.remove('is-hot');
      });
      on(p.link, 'pointermove', ((e: PointerEvent) => {
        const r = p.link.getBoundingClientRect();
        p.lx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        p.ly = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      }) as EventListener);
    }
    on(p.link, 'focus', () => { hot = i; p.slot.classList.add('is-hot'); });
    on(p.link, 'blur', () => { if (hot === i) hot = -1; p.slot.classList.remove('is-hot'); });
  });
  on(hub, 'pointermove', onMove as EventListener);
  on(window, 'resize', layout);

  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) {
      if (!seenAt) seenAt = performance.now();
      running = true;
      raf = requestAnimationFrame(frame);
    } else if (!en.isIntersecting && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }, { threshold: 0.05 });

  layout();
  io.observe(field);

  teardownFn = () => {
    featureTeardown();
    cancelAnimationFrame(raf);
    io.disconnect();
    listeners.forEach(([el, type, fn]) => el.removeEventListener(type, fn));
  };
}

/* ==========================================================================
   Featured card
   ========================================================================== */
function sprite(rgb: string, size = 48) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, `rgba(255,248,230,0.95)`);
  gr.addColorStop(0.18, `rgba(${rgb},0.85)`);
  gr.addColorStop(0.5, `rgba(${rgb},0.18)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return c;
}

function startFeature(hub: HTMLElement): () => void {
  const link = hub.querySelector<HTMLElement>('.hfeat');
  const canvas = hub.querySelector<HTMLCanvasElement>('.hfeat__canvas');
  if (!link || !canvas) return () => {};
  const ctx = canvas.getContext('2d')!;
  const layers = [...link.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({ el, d: parseFloat(el.dataset.depth || '0') }));
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = window.innerWidth < 700;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const gold = sprite('242,214,151');
  const violet = sprite('170,150,255');
  const ivory = sprite('255,240,215', 24);

  // The vine: two strands of light winding around each other, plus loose spores
  const N = small ? 220 : 460;
  const helix = Array.from({ length: N }, (_, i) => {
    const strand = i % 2;
    const loose = Math.random() < 0.28;
    return {
      u: Math.random() * 2 - 1, // position along the vine, -1..1
      strand,
      off: loose ? 0.4 + Math.random() * 1.1 : 0.85 + Math.random() * 0.3, // radius factor
      jit: (Math.random() - 0.5) * 0.5,
      size: loose ? 0.6 + Math.random() * 0.8 : 0.9 + Math.random() * 1.3,
      sp: 0.02 + Math.random() * 0.05,
      ph: Math.random() * 6.28,
    };
  });
  // Star tunnel
  const STARS = small ? 70 : 150;
  const stars = Array.from({ length: STARS }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() }));

  let w = 0, h = 0, raf = 0, running = false;
  let tx = 0, ty = 0, cx = 0, cy = 0, hover = 0, hoverS = 0;
  const t0 = performance.now();

  const size = () => {
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000;
    cx += (tx - cx) * 0.07;
    cy += (ty - cy) * 0.07;
    hoverS += (hover - hoverS) * 0.05;

    // card tilt + depth layers
    const idleX = Math.sin(t * 0.3) * 0.25, idleY = Math.cos(t * 0.24) * 0.2;
    const ax = cx + idleX * (1 - hoverS), ay = cy + idleY * (1 - hoverS);
    link.style.transform = `rotateX(${(-ay * 4.5).toFixed(2)}deg) rotateY(${(ax * 6.5).toFixed(2)}deg) translateZ(${(hoverS * 26).toFixed(1)}px) scale(${(1 + hoverS * 0.012).toFixed(4)})`;
    for (const l of layers) l.el.style.transform = `translate3d(${(ax * l.d * 16).toFixed(2)}px, ${(ay * l.d * 11).toFixed(2)}px, 0)`;

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const f = Math.min(w, 900) * 0.9; // focal length
    const ox = w * (w >= 900 ? 0.58 : 0.5) + ax * 18, oy = h * 0.4 + ay * 12;

    // star tunnel: slow drift towards the viewer, faster on hover
    const speed = 0.0018 + hoverS * 0.006;
    for (const s of stars) {
      const pz = s.z;
      s.z -= speed;
      if (s.z <= 0.02) { s.z = 1; s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; continue; }
      const k = 0.18 / s.z, kp = 0.18 / pz;
      const x = ox + s.x * w * k * 0.5, y = oy + s.y * h * k * 0.5;
      const xp = ox + s.x * w * kp * 0.5, yp = oy + s.y * h * kp * 0.5;
      const a = Math.min(1, (1 - s.z) * 1.1) * 0.7;
      ctx.strokeStyle = `rgba(255,240,215,${a * 0.6})`;
      ctx.lineWidth = Math.max(0.4, (1 - s.z) * 1.6);
      ctx.beginPath(); ctx.moveTo(xp, yp); ctx.lineTo(x, y); ctx.stroke();
      const r = (1 - s.z) * 5;
      ctx.globalAlpha = a;
      ctx.drawImage(ivory, x - r, y - r, r * 2, r * 2);
    }

    // the vine helix, turning around its own axis, yawing with the cursor
    const len = w * (w >= 900 ? 0.62 : 0.95);
    const R = Math.min(h * 0.17, 110);
    const yaw = -0.45 + ax * 0.35, pitch = 0.18 + ay * 0.2;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    for (const p of helix) {
      const u = ((p.u + t * p.sp * 0.25 + 1) % 2) - 1;
      const ang = u * Math.PI * 3.2 + t * 0.6 + p.strand * Math.PI + p.jit;
      const rad = R * p.off * (0.75 + 0.25 * Math.cos(u * Math.PI));
      let x = (u * len) / 2;
      let y = Math.cos(ang) * rad + Math.sin(t * 0.8 + p.ph) * 3;
      let z = Math.sin(ang) * rad;
      // yaw (around y), then pitch (around x)
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const sc = f / (f + z2 + 260);
      const px = ox + x1 * sc, py = oy + y2 * sc;
      const near = Math.max(0, Math.min(1, 0.5 - z2 / (R * 2.4)));
      const edge = 1 - Math.pow(Math.abs(u), 6);
      const tw = 0.65 + 0.35 * Math.sin(t * 2 + p.ph);
      const r = (4 + near * 9) * p.size * sc * (1 + hoverS * 0.2);
      ctx.globalAlpha = (0.18 + near * 0.62) * edge * tw;
      ctx.drawImage(p.strand ? violet : gold, px - r, py - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  const listeners: Array<[EventTarget, string, EventListener]> = [];
  const on = (el: EventTarget, type: string, fn: EventListener) => { el.addEventListener(type, fn); listeners.push([el, type, fn]); };
  if (fine) {
    on(link, 'pointermove', ((e: PointerEvent) => {
      const r = link.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    }) as EventListener);
    on(link, 'pointerenter', () => (hover = 1));
    on(link, 'pointerleave', () => { hover = 0; tx = ty = 0; });
  }
  on(link, 'focus', () => (hover = 1));
  on(link, 'blur', () => (hover = 0));
  on(window, 'resize', size);

  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !running) { running = true; size(); raf = requestAnimationFrame(frame); }
    else if (!en.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0.02 });
  io.observe(link);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    listeners.forEach(([el, type, fn]) => el.removeEventListener(type, fn));
  };
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  teardownFn?.();
  teardownFn = null;
});
