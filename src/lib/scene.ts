/**
 * Procedural SVG rainforest scenes used as art-directed placeholders until real
 * photography and film are supplied. Deterministic (seeded) so builds are stable.
 */

export type SceneName =
  | 'dawn'
  | 'canopy'
  | 'river'
  | 'mist'
  | 'maloca'
  | 'night'
  | 'garden'
  | 'tambo'
  | 'fire'
  | 'leaf';

export const W = 1600;
export const H = 1000;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => Math.round(n * 10) / 10;

/** A canopy line made of overlapping tree crowns (arcs). */
export function canopy(seed: number, baseY: number, amp: number, minR = 28, maxR = 90) {
  const r = rng(seed);
  let x = -60;
  let y = baseY - r() * amp;
  let d = `M-80,${H + 10} L-80,${f(y)} L${x},${f(y)}`;
  while (x < W + 80) {
    const rad = minR + r() * (maxR - minR);
    const nx = x + rad * (1.1 + r() * 0.8);
    const ny = baseY - r() * amp;
    d += ` A${f(rad)},${f(rad * (0.75 + r() * 0.35))} 0 0 1 ${f(nx)},${f(ny)}`;
    x = nx;
    y = ny;
  }
  d += ` L${W + 80},${H + 10} Z`;
  return d;
}

/** Tall emergent trees (kapok / lupuna) poking above the canopy. */
export function emergents(seed: number, baseY: number, count: number) {
  const r = rng(seed);
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = 80 + r() * (W - 160);
    const h = 120 + r() * 160;
    const top = baseY - h;
    const tw = 5 + r() * 5;
    parts.push(`M${f(x - tw)},${baseY} L${f(x - tw * 0.5)},${f(top + 30)} L${f(x + tw * 0.5)},${f(top + 30)} L${f(x + tw)},${baseY} Z`);
    // umbrella crown
    const cw = 90 + r() * 110;
    let cx = x - cw;
    let d = `M${f(cx)},${f(top + 40)}`;
    while (cx < x + cw) {
      const rad = 18 + r() * 26;
      const nx = Math.min(x + cw, cx + rad * 1.6);
      d += ` A${f(rad)},${f(rad * 0.8)} 0 0 1 ${f(nx)},${f(top + 30 + r() * 20 - (1 - Math.abs(nx - x) / cw) * 34)}`;
      cx = nx;
    }
    d += ` Q${f(x)},${f(top + 70)} ${f(x - cw)},${f(top + 40)} Z`;
    parts.push(d);
  }
  return parts.join(' ');
}

/** Palm trees: trunk + drooping fronds. */
export function palms(seed: number, baseY: number, count: number, scale = 1) {
  const r = rng(seed);
  const out: { trunk: string; fronds: string }[] = [];
  for (let i = 0; i < count; i++) {
    const x = r() * W;
    const h = (220 + r() * 220) * scale;
    const lean = (r() - 0.5) * 80 * scale;
    const tx = x + lean;
    const ty = baseY - h;
    const trunk = `M${f(x)},${baseY} Q${f(x + lean * 0.2)},${f(baseY - h * 0.5)} ${f(tx)},${f(ty)}`;
    let fronds = '';
    const n = 7 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r() * 0.4;
      const len = (90 + r() * 70) * scale;
      const ex = tx + Math.cos(a) * len;
      const ey = ty + Math.abs(Math.sin(a)) * len * 0.35 + len * 0.45;
      const mx = tx + Math.cos(a) * len * 0.55;
      const my = ty - len * 0.22;
      const w = 9 * scale;
      fronds += ` M${f(tx)},${f(ty)} Q${f(mx)},${f(my - w)} ${f(ex)},${f(ey)} Q${f(mx)},${f(my + w)} ${f(tx)},${f(ty)} Z`;
    }
    out.push({ trunk, fronds });
  }
  return out;
}

/** Large foreground leaves (banana / heliconia) framing the shot. */
export function leaves(seed: number, side: 'left' | 'right' | 'both', count: number, scale = 1) {
  const r = rng(seed);
  const out: { d: string; rib: string; t: string }[] = [];
  for (let i = 0; i < count; i++) {
    const s = side === 'both' ? (i % 2 ? 'right' : 'left') : side;
    const len = (380 + r() * 360) * scale;
    const w = len * (0.16 + r() * 0.1);
    const x = s === 'left' ? -40 + r() * 180 : W + 40 - r() * 180;
    const y = H + 40 - r() * 160;
    const ang = s === 'left' ? 20 + r() * 55 : -20 - r() * 55;
    const bend = (r() - 0.3) * w * 0.9 * (s === 'left' ? 1 : -1);
    const d = `M0,0 C${f(w + bend)},${f(-len * 0.25)} ${f(w * 0.8 + bend)},${f(-len * 0.75)} ${f(bend * 1.4)},${f(-len)} C${f(-w * 0.8 + bend)},${f(-len * 0.75)} ${f(-w + bend)},${f(-len * 0.25)} 0,0 Z`;
    const rib = `M0,0 Q${f(bend * 0.8)},${f(-len * 0.5)} ${f(bend * 1.4)},${f(-len)}`;
    out.push({ d, rib, t: `translate(${f(x)} ${f(y)}) rotate(${f(ang)})` });
  }
  return out;
}

export function stars(seed: number, count: number, maxY = H * 0.55) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    x: f(r() * W),
    y: f(r() * maxY),
    r: f(0.4 + r() * 1.5),
    o: f(0.3 + r() * 0.7),
  }));
}

export function fireflies(seed: number, count: number) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    x: f(r() * W),
    y: f(H * 0.55 + r() * H * 0.4),
    r: f(1.4 + r() * 2.4),
    delay: f(r() * 9),
    dur: f(9 + r() * 9),
  }));
}

export interface Palette {
  sky: [string, string, string];
  glow: string;
  glowPos: [number, number];
  far: string;
  mid: string;
  near: string;
  fore: string;
  mist: string;
  water?: [string, string];
  rays?: boolean;
  stars?: boolean;
  fireflies?: boolean;
  structure?: 'maloca' | 'tambo' | 'fire';
}

export const palettes: Record<SceneName, Palette> = {
  dawn: {
    sky: ['#2b3a35', '#c99a6b', '#f0d6a8'],
    glow: '#ffdca3',
    glowPos: [0.62, 0.58],
    far: '#7d8a76',
    mid: '#3f5245',
    near: '#1d2d23',
    fore: '#0c140f',
    mist: '#f3e2c4',
    water: ['#d7b384', '#2a3a31'],
    rays: true,
  },
  canopy: {
    sky: ['#cfdcc4', '#7f9a7c', '#2b4434'],
    glow: '#fff3d1',
    glowPos: [0.3, 0.05],
    far: '#6c8a6f',
    mid: '#36533f',
    near: '#1a2e21',
    fore: '#0a120d',
    mist: '#e6efdc',
    rays: true,
  },
  river: {
    sky: ['#1f2b2e', '#5f706b', '#c9b48e'],
    glow: '#f2d3a0',
    glowPos: [0.35, 0.6],
    far: '#58675f',
    mid: '#2d3c35',
    near: '#17221c',
    fore: '#0a100c',
    mist: '#d9d3bd',
    water: ['#a99777', '#1b2621'],
  },
  mist: {
    sky: ['#9fae9e', '#c7cfbd', '#e4e4d3'],
    glow: '#ffffff',
    glowPos: [0.5, 0.3],
    far: '#a7b4a3',
    mid: '#7b8f7c',
    near: '#4a5f4d',
    fore: '#1f2d23',
    mist: '#f1f1e6',
  },
  maloca: {
    sky: ['#070b10', '#141d22', '#2a2b25'],
    glow: '#ff9b4a',
    glowPos: [0.5, 0.7],
    far: '#1b2522',
    mid: '#111916',
    near: '#0a0f0c',
    fore: '#040705',
    mist: '#3c3a33',
    stars: true,
    fireflies: true,
    structure: 'maloca',
  },
  night: {
    sky: ['#05080d', '#0f1820', '#1d2a2a'],
    glow: '#9fc2c9',
    glowPos: [0.72, 0.18],
    far: '#18241f',
    mid: '#0f1813',
    near: '#08100b',
    fore: '#030604',
    mist: '#2e3d3c',
    stars: true,
    fireflies: true,
  },
  garden: {
    sky: ['#e9d9b5', '#b9a77a', '#5d6b48'],
    glow: '#fff0c7',
    glowPos: [0.8, 0.2],
    far: '#93986f',
    mid: '#5b6a45',
    near: '#2f3d26',
    fore: '#141b10',
    mist: '#f5ead0',
    rays: true,
  },
  tambo: {
    sky: ['#3a4636', '#b58b5d', '#e9c992'],
    glow: '#ffd28a',
    glowPos: [0.25, 0.55],
    far: '#76805f',
    mid: '#3d4b35',
    near: '#1f2a1c',
    fore: '#0b100a',
    mist: '#f0dcb6',
    structure: 'tambo',
    rays: true,
  },
  fire: {
    sky: ['#060606', '#130d0a', '#2a160c'],
    glow: '#ff7a2e',
    glowPos: [0.5, 0.82],
    far: '#1a1410',
    mid: '#100c09',
    near: '#090706',
    fore: '#030202',
    mist: '#4a2b18',
    fireflies: true,
    structure: 'fire',
  },
  leaf: {
    sky: ['#203528', '#3e5d44', '#6f8f69'],
    glow: '#e9f5c9',
    glowPos: [0.7, 0.25],
    far: '#557458',
    mid: '#2f4b35',
    near: '#1a2e20',
    fore: '#0c170f',
    mist: '#cfe0bf',
    rays: true,
  },
};

export const sceneLabels: Record<SceneName, { en: string; es: string }> = {
  dawn: { en: 'Sunrise over the river', es: 'Amanecer sobre el río' },
  canopy: { en: 'Light through the canopy', es: 'Luz entre el dosel' },
  river: { en: 'The river at dusk', es: 'El río al atardecer' },
  mist: { en: 'Morning mist', es: 'Neblina matinal' },
  maloca: { en: 'The maloca at night', es: 'La maloca de noche' },
  night: { en: 'Amazon night', es: 'Noche amazónica' },
  garden: { en: 'The medicine garden', es: 'El jardín medicinal' },
  tambo: { en: 'A private tambo', es: 'Un tambo privado' },
  fire: { en: 'Evening fire', es: 'Fuego al anochecer' },
  leaf: { en: 'Leaf study', es: 'Estudio de hoja' },
};

/** Static scene files: 8 seed variants per scene, generated at build time. */
export const SCENE_VARIANTS = 8;
export function sceneFile(name: SceneName, seed: number) {
  return `/scenes/${name}-${((seed % SCENE_VARIANTS) + SCENE_VARIANTS) % SCENE_VARIANTS}.svg`;
}
