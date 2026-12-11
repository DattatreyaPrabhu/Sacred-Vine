/**
 * Travel globe: a slowly turning globe of golden land dots. A small plane flies great-circle
 * routes from cities around the world to Lima (LIM), leaving a glowing trail, and the globe
 * turns to follow it. Drag to spin it by hand. Land dots: /data/land-dots.json (generated
 * from Natural Earth 110m land via world-atlas). Pauses when off screen; static frame for
 * reduced motion.
 */
type LatLon = [number, number];
const LIMA: LatLon = [-12.02, -77.11];
const IQUITOS: LatLon = [-3.78, -73.31];
const ORIGINS: { name: string; at: LatLon }[] = [
  { name: 'London', at: [51.47, -0.45] },
  { name: 'Madrid', at: [40.47, -3.56] },
  { name: 'New York', at: [40.64, -73.78] },
  { name: 'Los Angeles', at: [33.94, -118.4] },
  { name: 'Sydney', at: [-33.94, 151.18] },
  { name: 'São Paulo', at: [-23.43, -46.47] },
];

const rad = Math.PI / 180;
const toVec = ([lat, lon]: LatLon) => [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
const toLatLon = (v: number[]): LatLon => [Math.asin(Math.max(-1, Math.min(1, v[2]))) / rad, Math.atan2(v[1], v[0]) / rad];
function slerp(a: number[], b: number[], t: number) {
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(d);
  if (om < 1e-6) return a;
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const angDiff = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;

let teardown: (() => void) | null = null;

async function init() {
  const wrap = document.querySelector<HTMLElement>('[data-globe]');
  if (!wrap) return;
  const canvas = wrap.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const legs = document.querySelectorAll<HTMLElement>('[data-globe-leg]');
  const label = document.querySelector<HTMLElement>('[data-globe-from]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dots: LatLon[] = [];
  try {
    dots = await (await fetch('/data/land-dots.json')).json();
  } catch {}

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let size = 0, raf = 0, running = false, alive = true;
  let lon0 = -60, lat0 = 0; // view centre
  let dragging = false, dragX = 0, dragY = 0, userLon = 0, userLat = 0, lastInteract = -1e9;
  let route = 0, routeStart = performance.now();
  const FLY = 6.5, HOLD = 2.2;

  const resize = () => {
    const r = wrap.getBoundingClientRect();
    size = r.width;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const project = (ll: LatLon, alt = 0) => {
    const R = size * 0.38 * (1 + alt);
    const phi = ll[0] * rad, lam = ll[1] * rad, p0 = lat0 * rad, l0 = lon0 * rad;
    const cosc = Math.sin(p0) * Math.sin(phi) + Math.cos(p0) * Math.cos(phi) * Math.cos(lam - l0);
    const x = R * Math.cos(phi) * Math.sin(lam - l0);
    const y = R * (Math.cos(p0) * Math.sin(phi) - Math.sin(p0) * Math.cos(phi) * Math.cos(lam - l0));
    const vis = cosc > 0 || Math.hypot(x, y) > size * 0.38;
    return { x: size / 2 + x, y: size / 2 - y, cosc, vis };
  };

  const setLeg = (n: number) => legs.forEach((l, k) => l.toggleAttribute('data-active', k === n));

  const draw = (now: number) => {
    const t = (now - routeStart) / 1000;
    const o = ORIGINS[route];
    const a = toVec(o.at), b = toVec(LIMA);
    const fly = Math.min(1, t / FLY);
    const pe = ease(fly);
    const planeLL = toLatLon(slerp(a, b, pe));

    // follow the plane unless the visitor is turning the globe
    const idle = now - lastInteract > 2500;
    if (!dragging && idle) {
      const target = toLatLon(slerp(a, b, Math.min(1, pe + 0.08)));
      lon0 += angDiff(lon0, target[1] + 8) * 0.03;
      lat0 += (target[0] * 0.55 - lat0) * 0.03;
    }

    ctx.clearRect(0, 0, size, size);
    const R = size * 0.38, cx = size / 2, cy = size / 2;

    // sphere body + rim light
    const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, 'rgba(36,62,48,0.95)');
    body.addColorStop(0.7, 'rgba(15,30,23,0.96)');
    body.addColorStop(1, 'rgba(8,16,12,0.98)');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    const rim = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.12);
    rim.addColorStop(0, 'rgba(242,214,151,0)');
    rim.addColorStop(0.45, 'rgba(242,214,151,0.28)');
    rim.addColorStop(1, 'rgba(160,140,255,0)');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2); ctx.fill();

    // graticule
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = 'rgba(242,214,151,0.08)';
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let pen = false;
      for (let lon = -180; lon <= 180; lon += 4) {
        const p = project([lat, lon]);
        if (p.cosc > 0) { pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let pen = false;
      for (let lat = -88; lat <= 88; lat += 4) {
        const p = project([lat, lon]);
        if (p.cosc > 0) { pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
      }
      ctx.stroke();
    }

    // land dots
    const ds = Math.max(1, size / 420);
    for (const d of dots) {
      const p = project(d);
      if (p.cosc <= 0) continue;
      const peru = Math.abs(d[0] - LIMA[0]) < 9 && Math.abs(d[1] - LIMA[1]) < 7;
      ctx.fillStyle = peru ? `rgba(255,240,201,${0.5 + p.cosc * 0.5})` : `rgba(242,214,151,${0.15 + p.cosc * 0.6})`;
      const s = ds * (0.7 + p.cosc * 0.9) * (peru ? 1.4 : 1);
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }

    // all routes, faint
    ctx.globalCompositeOperation = 'lighter';
    ORIGINS.forEach((org, k) => {
      const A = toVec(org.at);
      ctx.beginPath(); let pen = false;
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const p = project(toLatLon(slerp(A, b, u)), Math.sin(u * Math.PI) * 0.12);
        if (p.vis) { pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
      }
      ctx.strokeStyle = k === route ? 'rgba(160,140,255,0.35)' : 'rgba(160,140,255,0.12)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      const op = project(org.at);
      if (op.cosc > 0) {
        ctx.fillStyle = k === route ? 'rgba(255,240,201,0.95)' : 'rgba(201,184,255,0.6)';
        ctx.beginPath(); ctx.arc(op.x, op.y, k === route ? 3 : 2, 0, Math.PI * 2); ctx.fill();
      }
    });

    // the active trail
    const steps = 80;
    let prev: ReturnType<typeof project> | null = null;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * pe;
      const p = project(toLatLon(slerp(a, b, u)), Math.sin(u * Math.PI) * 0.12);
      if (prev && p.vis && prev.vis) {
        const k = i / steps;
        ctx.strokeStyle = `rgba(242,214,151,${0.15 + k * 0.85})`;
        ctx.lineWidth = 1 + k * 2;
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      prev = p;
    }

    // Lima beacon
    const lp = project(LIMA);
    if (lp.cosc > 0) {
      const pulse = (now / 1000) % 1.8 / 1.8;
      ctx.strokeStyle = `rgba(242,214,151,${1 - pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 4 + pulse * 22, 0, Math.PI * 2); ctx.stroke();
      const g = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, 14);
      g.addColorStop(0, 'rgba(255,248,230,1)');
      g.addColorStop(0.3, 'rgba(242,214,151,0.8)');
      g.addColorStop(1, 'rgba(242,214,151,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = `600 ${Math.max(10, size / 46)}px Jost Variable, Jost, sans-serif`;
      ctx.fillStyle = 'rgba(251,244,230,0.95)';
      ctx.fillText('LIMA · LIM', lp.x + 12, lp.y - 10);
      ctx.globalCompositeOperation = 'lighter';
    }

    // onward leg: Lima → Iquitos, a dashed gold line with a small beacon
    {
      const la = toVec(LIMA), lb = toVec(IQUITOS);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(242,214,151,0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 24; i++) {
        const q = project(toLatLon(slerp(la, lb, i / 24)), Math.sin((i / 24) * Math.PI) * 0.02);
        if (q.cosc <= 0) { started = false; continue; }
        if (!started) { ctx.moveTo(q.x, q.y); started = true; } else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const ip = project(IQUITOS);
      if (ip.cosc > 0) {
        ctx.fillStyle = 'rgba(255,240,201,0.95)';
        ctx.beginPath(); ctx.arc(ip.x, ip.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `600 ${Math.max(9, size / 54)}px Jost Variable, Jost, sans-serif`;
        ctx.fillStyle = 'rgba(251,244,230,0.85)';
        ctx.fillText('IQUITOS · IQT', ip.x + 9, ip.y - 6);
        ctx.globalCompositeOperation = 'lighter';
      }
    }

    // the plane
    if (fly < 1) {
      const alt = Math.sin(pe * Math.PI) * 0.12;
      const p = project(planeLL, alt);
      const ahead = project(toLatLon(slerp(a, b, Math.min(1, pe + 0.01))), Math.sin(Math.min(1, pe + 0.01) * Math.PI) * 0.12);
      if (p.vis) {
        const ang = Math.atan2(ahead.y - p.y, ahead.x - p.x);
        const s = Math.max(0.8, size / 520) * (1 + alt * 2);
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26 * s);
        glow.addColorStop(0, 'rgba(255,240,201,0.6)');
        glow.addColorStop(1, 'rgba(255,240,201,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(p.x, p.y, 26 * s, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.scale(s, s);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff6e0';
        ctx.beginPath();
        ctx.moveTo(11, 0); ctx.lineTo(8, -1.3); ctx.lineTo(1.5, -1.6); ctx.lineTo(-3, -9); ctx.lineTo(-5.5, -9); ctx.lineTo(-3, -1.6);
        ctx.lineTo(-8, -1.4); ctx.lineTo(-10.5, -4.5); ctx.lineTo(-12, -4.5); ctx.lineTo(-11, 0);
        ctx.lineTo(-12, 4.5); ctx.lineTo(-10.5, 4.5); ctx.lineTo(-8, 1.4); ctx.lineTo(-3, 1.6); ctx.lineTo(-5.5, 9); ctx.lineTo(-3, 9);
        ctx.lineTo(1.5, 1.6); ctx.lineTo(8, 1.3); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // next route
    if (t > FLY + HOLD) {
      route = (route + 1) % ORIGINS.length;
      routeStart = now;
      if (label) label.textContent = ORIGINS[route].name;
    }
    setLeg(fly < 1 ? 0 : 1);
  };

  const loop = (now: number) => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    draw(now);
  };

  // drag to spin
  const down = (e: PointerEvent) => { dragging = true; dragX = e.clientX; dragY = e.clientY; userLon = lon0; userLat = lat0; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    lon0 = userLon - (e.clientX - dragX) * 0.4;
    lat0 = Math.max(-60, Math.min(60, userLat + (e.clientY - dragY) * 0.3));
    lastInteract = performance.now();
    if (reduced) draw(routeStart + FLY * 1000 * 0.6);
  };
  const up = () => { dragging = false; lastInteract = performance.now(); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  if (label) label.textContent = ORIGINS[route].name;

  resize();
  window.addEventListener('resize', resize);
  if (reduced) {
    // one still frame: a plane part-way to Lima
    lon0 = -70; lat0 = 5;
    routeStart = performance.now() - FLY * 1000 * 0.6;
    draw(performance.now());
  }

  const io = new IntersectionObserver(([en]) => {
    if (reduced) return;
    if (en.isIntersecting && !running) { running = true; routeStart = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!en.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  });
  io.observe(wrap);

  teardown = () => {
    alive = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    window.removeEventListener('resize', resize);
  };
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => { teardown?.(); teardown = null; });
