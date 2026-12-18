/**
 * The long Discover page (/discover): the river journey opening, then every chapter in the
 * owner's order (2026-12-11). Each chapter keeps its old slug as its anchor, so links such as
 * href(lang, 'faq') land on /discover#faq.
 */
import { photoSrc } from '../lib/media';

export const DISCOVER = 'discover';

export type Chapter = { slug: string; img?: string; pos?: string };

/** Order on the page. img = the hub card photo, used for the chapter header where there is one. */
export const CHAPTERS: Chapter[] = [
  { slug: 'our-story', img: '/media/our-story-team.webp', pos: '50% 38%' },
  { slug: 'accommodation', img: photoSrc('tambo-cabin', 2000), pos: '50% 50%' },
  { slug: 'preparation', img: '/media/pillar-journey.webp', pos: '45% 55%' },
  { slug: 'safety', img: '/media/pillar-safety.webp', pos: '63% 50%' },
  { slug: 'films' },
  { slug: 'faq' },
  { slug: 'gallery' },
  { slug: 'contact', img: photoSrc('pavilion-cabin', 2000), pos: '50% 50%' },
];

/** Slugs that now live as sections of /discover (plus the opening, #location). */
/** 'the-retreat' and 'ceremonies' were folded in (owner, 2026-12-17): #the-retreat is now on
 * Accommodation and #ceremonies on Expectations, so old links still land in the right place.
 * 'experiences' was folded into Expectations (owner, 2026-12-18): #experiences is its row there.
 * 'the-amazon' was folded in too (2026-12-18): #the-amazon is the Climate & seasons row. */
export const SECTION_SLUGS = new Set(['location', 'the-retreat', 'ceremonies', 'experiences', 'the-amazon', ...CHAPTERS.map((c) => c.slug)]);

/**
 * The river journey that opens /discover: one beat per step, scroll-driven.
 * video: the owner's clip, made with clip('<name>') from files in public/media/journey/:
 *   <name>-wide.mp4 (landscape screens; a square crop of upright phone clips, centred on the
 *   people, boat or path), <name>-tall.mp4 (phones / portrait), and a .webp poster for each.
 *   Clips are seamless loops (the end crossfades into the start, baked into the file), graded
 *   gently golden, played slowly (0.7x), muted, in the background of their beat.
 * Without a video the beat shows `photo` or a placeholder `scene` with "film coming soon".
 */
export type BeatVideo = { wide: string; tall: string; posterWide: string; posterTall: string };
const clip = (name: string): BeatVideo => ({
  wide: `/media/journey/${name}-wide.mp4`,
  tall: `/media/journey/${name}-tall.mp4`,
  posterWide: `/media/journey/${name}-wide.webp`,
  posterTall: `/media/journey/${name}-tall.webp`,
});

export type Beat = {
  key: string;
  scene: 'river' | 'mist' | 'dawn' | 'canopy' | 'garden' | 'tambo' | 'maloca' | 'night';
  photo?: string;
  video: BeatVideo | null;
  /** where the traveller is on the route map, 0 → 1 */
  at: number;
  en: { t: string; d: string };
  es: { t: string; d: string };
};

export const BEATS: Beat[] = [
  {
    key: 'iquitos', scene: 'dawn', video: clip('01-iquitos'), at: 0,
    en: { t: 'Welcome to <em>Iquitos</em>', d: 'Upon arrival at Iquitos Airport, you will be welcomed by Augusto, who will organise your onward transportation.' },
    es: { t: 'Bienvenido a <em>Iquitos</em>', d: 'Al llegar al aeropuerto de Iquitos, te recibirá Augusto, quien organizará tu traslado.' },
  },
  {
    key: 'river', scene: 'river', video: clip('02-river'), at: 0.18,
    en: { t: 'Along the <em>Amazon River</em>', d: 'From Iquitos, you travel by boat along the Amazon River, taking in the surrounding rainforest and river landscape.' },
    es: { t: 'Por el <em>río Amazonas</em>', d: 'Desde Iquitos viajas en bote por el río Amazonas, contemplando la selva y el paisaje del río.' },
  },
  {
    key: 'landing', scene: 'mist', video: clip('03-landing'), at: 0.55,
    en: { t: 'Stepping onto <em>the land</em>', d: 'The boat comes in to the riverbank near Sinchicuy, and you step off onto Amazon soil.' },
    es: { t: 'Pisando <em>tierra</em>', d: 'El bote llega a la orilla cerca de Sinchicuy y bajas a tierra amazónica.' },
  },
  {
    key: 'village', scene: 'tambo', video: clip('04-village'), at: 0.66,
    en: { t: 'Through <em>Sinchicuy</em> village', d: 'Your path leads through Sinchicuy village, along the Amazon River.' },
    es: { t: 'Por el pueblo de <em>Sinchicuy</em>', d: 'Tu camino atraviesa el pueblo de Sinchicuy, a orillas del río Amazonas.' },
  },
  {
    key: 'track', scene: 'garden', video: clip('05-track'), at: 0.8,
    en: { t: 'The long <em>dirt track</em>', d: 'From the village, you complete the final walk along the long dirt track towards the retreat centre.' },
    es: { t: 'El largo <em>camino de tierra</em>', d: 'Desde el pueblo, haces la caminata final por el largo camino de tierra hacia el centro de retiro.' },
  },
  {
    key: 'arrive', scene: 'canopy', photo: 'tambo-clearing', video: clip('06-arrive'), at: 0.93,
    en: { t: 'Arriving at the <em>retreat centre</em>', d: 'At the end of the track, you arrive at our retreat centre, nestled in Sinchicuy along the Amazon River.' },
    es: { t: 'Llegada al <em>centro de retiro</em>', d: 'Al final del camino llegas a nuestro centro de retiro, ubicado en Sinchicuy a orillas del río Amazonas.' },
  },
  {
    key: 'land', scene: 'maloca', photo: 'pavilion-cabin', video: null, at: 1,
    en: { t: 'The land, the main hall, <em>the maloca</em> and the rooms', d: 'Settle into the land: the main hall, the maloca and the retreat rooms that will be your home.' },
    es: { t: 'El terreno, el salón principal, <em>la maloca</em> y las habitaciones', d: 'Instálate en el terreno: el salón principal, la maloca y las habitaciones del retiro que serán tu hogar.' },
  },
];
