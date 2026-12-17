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
  sun?: boolean;
}

export const palettes: Record<SceneName, Palette> = {
  dawn: {
    sky: ['#3a3220', '#d69a45', '#ffe2a0'],
    glow: '#fff0c4',
    glowPos: [0.62, 0.56],
    far: '#a68a55',
    mid: '#4d4a2c',
    near: '#25291a',
    fore: '#11140b',
    mist: '#ffe6b0',
    water: ['#f0c57a', '#3a3220'],
    rays: true,
    sun: true,
  },
  canopy: {
    sky: ['#f6e2a8', '#b49a55', '#3a4a2a'],
    glow: '#fff3c8',
    glowPos: [0.32, 0.04],
    far: '#9a9a5e',
    mid: '#4f5c34',
    near: '#27331c',
    fore: '#10170c',
    mist: '#fbe9b8',
    rays: true,
  },
  river: {
    sky: ['#2c2418', '#a86f32', '#f3c77c'],
    glow: '#ffd98f',
    glowPos: [0.36, 0.6],
    far: '#7a6340',
    mid: '#3e3622',
    near: '#211d12',
    fore: '#0f0d08',
    mist: '#f2d49a',
    water: ['#e6b066', '#2a2115'],
    rays: true,
    sun: true,
  },
  mist: {
    sky: ['#c9b27e', '#ecd9a8', '#fbf0d2'],
    glow: '#fffaf0',
    glowPos: [0.55, 0.32],
    far: '#c7b48a',
    mid: '#9c8f5f',
    near: '#5f5f3a',
    fore: '#2b2d1a',
    mist: '#fff6df',
    rays: true,
    sun: true,
  },
  maloca: {
    sky: ['#0c0a08', '#1f170f', '#3a2614'],
    glow: '#ffb055',
    glowPos: [0.5, 0.7],
    far: '#2a2114',
    mid: '#1a150d',
    near: '#100c07',
    fore: '#060403',
    mist: '#5a3c1f',
    stars: true,
    fireflies: true,
    structure: 'maloca',
  },
  night: {
    sky: ['#0b0a0c', '#1d1812', '#3b2c18'],
    glow: '#f6d28a',
    glowPos: [0.72, 0.2],
    far: '#2a2618',
    mid: '#1a1810',
    near: '#0f0e09',
    fore: '#050504',
    mist: '#4c4027',
    stars: true,
    fireflies: true,
    sun: true,
  },
  garden: {
    sky: ['#f7e3ad', '#d3a85a', '#6b6a35'],
    glow: '#fff1c6',
    glowPos: [0.8, 0.22],
    far: '#b39d5c',
    mid: '#6c6a37',
    near: '#363a1d',
    fore: '#171a0c',
    mist: '#fff0cc',
    rays: true,
    sun: true,
  },
  tambo: {
    sky: ['#45391f', '#d3913f', '#fbd790'],
    glow: '#ffd88f',
    glowPos: [0.26, 0.55],
    far: '#9c8650',
    mid: '#4c4a2a',
    near: '#262816',
    fore: '#0e100a',
    mist: '#fde2a8',
    structure: 'tambo',
    rays: true,
    sun: true,
  },
  fire: {
    sky: ['#070504', '#1a0f07', '#3a1e0b'],
    glow: '#ff9a3c',
    glowPos: [0.5, 0.82],
    far: '#22180e',
    mid: '#150f09',
    near: '#0b0806',
    fore: '#030202',
    mist: '#6a3a16',
    fireflies: true,
    structure: 'fire',
  },
  leaf: {
    sky: ['#3d3f1f', '#9c8a3f', '#f1d68a'],
    glow: '#fff4cc',
    glowPos: [0.7, 0.25],
    far: '#8f8a4c',
    mid: '#4c5128',
    near: '#2a2f16',
    fore: '#10130a',
    mist: '#f8e6b2',
    rays: true,
    sun: true,
  },
};

export const sceneLabels: Record<SceneName, { en: string; es: string }> = {
  dawn: { en: 'Golden sunrise over the river', es: 'Amanecer dorado sobre el río' },
  canopy: { en: 'Golden light through the canopy', es: 'Luz dorada entre el dosel' },
  river: { en: 'The river at dusk', es: 'El río al atardecer' },
  mist: { en: 'Morning mist in golden light', es: 'Neblina matinal en luz dorada' },
  maloca: { en: 'The maloca at night', es: 'La maloca de noche' },
  night: { en: 'Moonrise over the forest', es: 'Salida de la luna sobre el bosque' },
  garden: { en: 'The medicine garden', es: 'El jardín medicinal' },
  tambo: { en: 'A private room', es: 'Una habitación privada' },
  fire: { en: 'Evening fire', es: 'Fuego al anochecer' },
  leaf: { en: 'Leaf study', es: 'Estudio de hoja' },
};

/** Static scene files: 8 seed variants per scene, generated at build time. */
export const SCENE_VARIANTS = 8;
export function sceneFile(name: SceneName, seed: number) {
  return `/scenes/${name}-${((seed % SCENE_VARIANTS) + SCENE_VARIANTS) % SCENE_VARIANTS}.svg`;
}
