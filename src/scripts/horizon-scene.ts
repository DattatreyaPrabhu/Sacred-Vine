/**
 * The sunrise over the Earth (owner brief, 2026-12-16, owner image 2), drawn in one full-screen
 * shader so it stays sharp at any size: deep space with violet nebulae and fine stars, the
 * curved limb of the Earth with its thin blue air and cloud-covered night side, the sun rising
 * on the horizon with a golden flare, and a small crescent moon. Hovering the title brightens
 * the sunrise; `dive` (0 → 1) falls towards the horizon and down into the clouds.
 * Every frame is a pure function of (t, hover, dive). Controller: src/scripts/horizon.ts.
 */
import {
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from 'three';

export interface HorizonScene {
  /** rise 0..1: the sun climbs a little as the visitor scrolls through the section */
  render(t: number, hover: number, dive: number, rise?: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
  readonly canvas: HTMLCanvasElement;
}

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uHover, uDive, uHaveTex, uTanH, uTanV, uRoll, uAlt, uPitch, uOct;
uniform vec3 uSun;
uniform sampler2D uTex;

float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++){ if (float(i) >= uOct) break; v += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; }
  return v;
}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

// a star field on the sky: one candidate star per cell of the direction grid
float stars(vec3 rd, float scale, float thresh, float size){
  vec3 p = rd * scale;
  vec3 c = floor(p);
  float h = h3(c + 13.1);
  if (h < thresh) return 0.;
  vec3 sp = c + .2 + .6 * vec3(h3(c + 1.7), h3(c + 4.3), h3(c + 8.9));
  float d = length(p - sp);
  float b = (h - thresh) / (1. - thresh);
  return exp(-d * d / (size * size)) * (.25 + b * b * 1.6);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;             // 0..1, y up
  vec2 nd = uv * 2. - 1.;
  vec2 q = rot(nd * vec2(uTanH, uTanV), uRoll);   // camera plane, rolled
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 F = vec3(0., sp, -cp), U = vec3(0., cp, sp), Rt = vec3(1., 0., 0.);
  vec3 rd = normalize(F + Rt * q.x + U * q.y);
  vec3 P = vec3(0., 1. + uAlt, 0.);
  vec3 L = normalize(uSun);

  // where the sun sits on screen (for the flare)
  vec3 lc = vec3(dot(L, Rt), dot(L, U), dot(L, F));
  vec2 sq = lc.xy / max(lc.z, 1e-3);
  vec2 sn = rot(sq, -uRoll) / vec2(uTanH, uTanV);  // ndc
  vec2 aspect = vec2(uRes.x / uRes.y, 1.);
  vec2 ds = (nd - sn) * aspect;                     // in screen heights
  float dsun = length(ds);

  vec3 col = vec3(0.);
  float hov = uHover;

  // ---------- the Earth ----------
  float b = dot(P, rd);
  float c = dot(P, P) - 1.;
  float disc = b * b - c;
  float tca = -b;
  float imp = tca > 0. ? sqrt(max(dot(P, P) - tca * tca, 0.)) : length(P); // closest approach to the centre
  float sunAz = pow(max(dot(normalize(rd.xz), normalize(L.xz)), 0.), 10.);      // towards the sun, sideways
  float sunAzWide = pow(max(dot(normalize(rd.xz), normalize(L.xz)), 0.), 2.);
  if (disc > 0. && -b - sqrt(disc) > 0.) {
    float t = -b - sqrt(disc);
    vec3 X = P + rd * t;
    vec3 N = normalize(X);
    // the night side: the camera hangs over the open ocean
    vec3 M = vec3(N.x, N.z, -N.y);
    float lat = asin(clamp(M.y, -1., 1.));
    float lon = atan(M.x, M.z);
    vec2 tuv = vec2(fract((lon + 3.14159265) / 6.2831853), .5 - lat / 3.14159265);
    vec3 tex = uHaveTex > .5 ? pow(texture2D(uTex, tuv).rgb, vec3(2.2)) : vec3(.01, .03, .1);
    float ocean = smoothstep(.36, .5, tex.b / (tex.r + tex.g + tex.b + 1e-3));
    vec3 ground = mix(tex * .55, vec3(.004, .012, .04), ocean);
    // clouds: broad weather systems with fine texture
    vec3 w = M * 16. + vec3(uTime * .006, 0., 0.);
    float cn = fbm(w) * .7 + fbm(M * 52. + 4.) * .42;
    float cloud = smoothstep(.5, .78, cn);
    float mu = dot(N, L);                       // sun height over this ground
    float twilight = smoothstep(-.1, .04, mu);
    float graze = 1. - max(dot(N, -rd), 0.);    // 1 at the limb
    // light on the clouds: faint blue night light, golden towards the sunrise
    vec3 lit = mix(vec3(.11, .15, .25) * (.6 + .8 * sunAzWide * smoothstep(.4, 1., graze)), vec3(.9, .6, .34), twilight * (.2 + .8 * sunAzWide) * .8);
    lit += vec3(1., .74, .45) * sunAz * twilight * 1.2;
    vec3 surf = mix(ground * (.2 + twilight * .5), lit * (.45 + .6 * cn), cloud * .9);
    // the sun's glint on the sea
    vec3 Rf = reflect(rd, N);
    surf += vec3(1., .75, .45) * pow(max(dot(Rf, L), 0.), 120.) * (1. - cloud) * 6.;
    // haze thickening towards the horizon
    vec3 air = mix(vec3(.1, .22, .55), vec3(1., .68, .4), sunAz * .9);
    surf = mix(surf, air * (.3 + .9 * sunAzWide), pow(graze, 14.) * .8);
    // as we fall, the clouds come up to meet us
    float fallK = smoothstep(.35, .9, uDive);
    vec3 goldCloud = mix(vec3(.55, .5, .62), vec3(1., .78, .48), .35 + .65 * sunAzWide) * (.25 + cloud * (.55 + cn * .7));
    surf = mix(surf, goldCloud, fallK * .85);
    col = surf;
  } else {
    // ---------- space ----------
    vec3 dir = rd;
    float hgt = imp - 1.;                            // height of the ray's lowest point above the ground
    // nebulae, gathered in the upper corners (owner image 2)
    vec2 im = vec2(uv.x, 1. - uv.y);
    float corner = smoothstep(.05, .5, abs(im.x - .5) * 1.45 + (1. - im.y) * .25 - .18) * smoothstep(.85, .2, im.y);
    float neb = fbm(dir * 2.6 + vec3(3.1, 0., 1.2));
    float neb2 = fbm(dir * 7.5 + vec3(neb * 1.6));
    float cloudN = smoothstep(.42, .82, neb * .65 + neb2 * .5) * corner;
    vec3 nebCol = mix(vec3(.16, .05, .32), vec3(.62, .28, .78), smoothstep(.55, .95, neb2));
    nebCol = mix(nebCol, vec3(.95, .55, .9), smoothstep(.78, .98, neb2) * .5);
    col += nebCol * cloudN * .95;
    col += vec3(1., .62, .95) * smoothstep(.84, 1., neb2) * cloudN * .6;   // bright knots
    col *= 1. - smoothstep(.45, .7, neb2) * corner * .25;   // dark dust lanes
    col += vec3(.035, .02, .08) * smoothstep(.35, .9, neb) * .5; // faint violet everywhere
    // stars, fine and many, a few bright
    float st = stars(dir, 560., .88, .26) * .55 + stars(dir, 210., .972, .2) * 1. + stars(dir, 80., .993, .14) * 2.2;
    vec3 sc = mix(vec3(.75, .82, 1.), vec3(1., .9, .8), h3(floor(dir * 190.)));
    col += sc * st * (1. - cloudN * .4) * (1. - uDive);
    // the thin air over the limb
    float rim = exp(-max(hgt, 0.) / .0025) * 1.1 + exp(-max(hgt, 0.) / .012) * .22 + exp(-max(hgt, 0.) / .05) * .05;
    vec3 rimCol = mix(vec3(.35, .62, 1.), vec3(1., .84, .62), sunAz);
    col += rimCol * rim * (.5 + 1.2 * sunAzWide + sunAz * (1.2 + hov * 1.4));
    // warm dawn light spreading along the horizon
    col += vec3(1., .55, .25) * exp(-max(hgt, 0.) / .02) * sunAz * (.5 + hov * .7);
  }

  // ---------- the moon: a small crescent, lit from the sunrise side ----------
  vec2 mo = (nd - vec2(.6, -.06)) * aspect;
  float mr = .045;
  float md = length(mo) / mr;
  if (md < 1.) {
    vec3 mn = vec3(mo / mr, sqrt(1. - md * md));
    vec3 ml = normalize(vec3(-.9, .1, -.55));
    float lit = smoothstep(-.05, .25, dot(mn, ml));
    float crater = .75 + .25 * fbm(vec3(mo * 90., 2.));
    vec3 mcol = vec3(.85, .84, .9) * lit * crater * .8 + vec3(.03, .035, .06) * crater;
    col = mix(col, mcol, smoothstep(1., .96, md) * (1. - uDive));
  }
  col += vec3(.6, .7, 1.) * exp(-max(md - 1., 0.) * 6.) * .025 * (1. - uDive);

  // ---------- bright stars with soft spikes ----------
  for (int i = 0; i < 3; i++){
    vec2 sp2 = i == 0 ? vec2(.8, .16) : i == 1 ? vec2(-.52, .46) : vec2(.22, .6);
    float sz = i == 0 ? 1. : .6;
    vec2 d = (nd - sp2) * aspect;
    float core = exp(-dot(d, d) / (.00002 * sz));
    float spike = (exp(-abs(d.y) / .0012) * exp(-abs(d.x) / (.05 * sz)) + exp(-abs(d.x) / .0012) * exp(-abs(d.y) / (.04 * sz))) * .45;
    float halo = exp(-length(d) / (.012 * sz)) * .25;
    col += vec3(.7, .82, 1.) * (core * 2. + spike + halo) * sz * (1. - uDive);
  }

  // ---------- the sun and its flare ----------
  float sunUp = lc.z > 0. ? 1. : 0.;
  float k = 1. + hov * .65 + uDive * 1.8;
  float core = exp(-dsun * dsun / .00003) * 3.;
  float glow = exp(-dsun / (.014 * k)) * .9 + exp(-dsun / (.06 * k)) * .22 + exp(-dsun / (.22 * k)) * .05;
  float streak = exp(-abs(ds.y) / (.0018 * (1. + hov * .5))) * exp(-abs(ds.x) / (.3 * k)) * .8;
  float ang = atan(ds.y, ds.x);
  float rays = pow(abs(sin(ang * 9. + 1.3)), 24.) * .55 + pow(abs(sin(ang * 5. + uTime * .05)), 40.) * .5;
  rays *= exp(-dsun / (.07 + hov * .14)) * (.35 + hov * .9) * (1. - smoothstep(.15, .6, uDive));
  // rays reach upwards, towards the title, when hovered
  rays *= mix(1., smoothstep(-.2, .6, ds.y / max(dsun, 1e-3)) * 1.6, hov);
  vec3 sunCol = vec3(1., .82, .55);
  col += sunUp * (vec3(1., .98, .92) * core + sunCol * glow * (1.2 + hov * .8) + vec3(1., .88, .7) * streak + sunCol * rays);

  // ---------- falling into the clouds: the light fills everything ----------
  col = mix(col, vec3(1., .88, .68) * 1.6, smoothstep(.78, 1., uDive));

  // tone map + gamma
  col = 1. - exp(-col * 1.15);
  // a whisper of grain keeps the gradients smooth
  col += (h3(vec3(gl_FragCoord.xy, uTime * 60.)) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

const VERT = /* glsl */ `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`;

export const EARTH_TEX = { lg: '/media/voyage/earth-4k.webp', sm: '/media/voyage/earth-2k.webp' };

export function createHorizon(canvas: HTMLCanvasElement, small: boolean): HorizonScene {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.5);
  renderer.setPixelRatio(dpr);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uRes: { value: new Vector2(1, 1) },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uDive: { value: 0 },
      uHaveTex: { value: 0 },
      uTex: { value: null as Texture | null },
      uTanH: { value: 0.7 },
      uTanV: { value: 0.4 },
      uRoll: { value: 0 },
      uAlt: { value: 0.1 },
      uPitch: { value: -0.3 },
      uOct: { value: small ? 4 : 5 },
      uSun: { value: new Vector3(0, 0, -1) },
    },
    depthTest: false,
    depthWrite: false,
  });
  scene.add(new Mesh(new PlaneGeometry(2, 2), mat));
  new TextureLoader().load(small ? EARTH_TEX.sm : EARTH_TEX.lg, (tex) => {
    tex.flipY = false;
    tex.wrapS = RepeatWrapping;
    tex.minFilter = LinearMipmapLinearFilter;
    mat.uniforms.uTex.value = tex;
    mat.uniforms.uHaveTex.value = 1;
  });

  const U = mat.uniforms;
  /** horizon height on screen (ndc, at the sun) and how high the camera hangs */
  let ALT0 = 0.075;
  const HORIZON_Y = -0.26; // owner image 2: the horizon peaks ~62% down the frame
  let sunDir = new Vector3();

  const camFor = (alt: number, tanV: number) => {
    const d = Math.acos(1 / (1 + alt));
    return -d + Math.atan(-HORIZON_Y * tanV);
  };
  const dirFor = (pitch: number, roll: number, qx: number, qy: number) => {
    // q is already rolled into camera space
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const F = new Vector3(0, sp, -cp), Up = new Vector3(0, cp, sp), R = new Vector3(1, 0, 0);
    void roll;
    return F.add(R.multiplyScalar(qx)).add(Up.multiplyScalar(qy)).normalize();
  };

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
    U.uRes.value.set(w * dpr, h * dpr);
    const aspect = w / h;
    let tanH: number, tanV: number;
    if (aspect >= 1) {
      tanH = 0.78;
      tanV = tanH / aspect;
    } else {
      // phones: keep the sky tall enough, the horizon still curving across the screen
      tanV = 0.62;
      tanH = tanV * aspect;
    }
    ALT0 = aspect >= 1 ? 0.075 : 0.16; // a taller screen needs a higher view to show the curve
    U.uTanH.value = tanH;
    U.uTanV.value = tanV;
    U.uRoll.value = aspect >= 1 ? 0.1 : 0.05; // the horizon leans: higher on the left (owner image 2)
    sunAt = -1; // recompute
  }
  /** the sun: a hair above the horizon, a little left of centre (owner image 2); rise 0..1 lifts it */
  let sunAt = -1;
  function placeSun(rise: number) {
    if (Math.abs(rise - sunAt) < 1e-4) return;
    sunAt = rise;
    const tanH = U.uTanH.value, tanV = U.uTanV.value, roll = U.uRoll.value;
    const pitch = camFor(ALT0, tanV);
    const sx = -0.075 * tanH, sy = (HORIZON_Y + 0.012 + rise * 0.05) * tanV;
    const c = Math.cos(roll), s = Math.sin(roll);
    sunDir = dirFor(pitch, roll, c * sx - s * sy, s * sx + c * sy);
    U.uSun.value.copy(sunDir);
  }

  function render(t: number, hover: number, dive: number, rise = 0.35) {
    placeSun(rise);
    U.uTime.value = t;
    U.uHover.value = hover;
    U.uDive.value = dive;
    const e = dive * dive * (3 - 2 * dive);
    const alt = ALT0 * Math.pow(1 - e, 1.6) + 0.012; // low enough to fill the view with cloud, high enough to keep its texture
    U.uAlt.value = alt;
    // falling: the camera follows the horizon down, then tips into the clouds
    U.uPitch.value = camFor(alt, U.uTanV.value) - e * e * 0.3;
    renderer.render(scene, camera);
  }

  function dispose() {
    mat.dispose();
    (U.uTex.value as Texture | null)?.dispose();
    renderer.dispose();
  }

  return { render, resize, dispose, canvas };
}
