/**
 * Guest stories (/testimonials). Every entry is a slot: until real material arrives it shows a
 * clearly marked placeholder. Never invent quotes, names or results.
 * TODO (owner): add guest films (mp4 in /public/media/testimonials/), photos and words, each
 * shared with the guest's written permission. Example film:
 *   { src: '/media/testimonials/anna.mp4', poster: '/media/testimonials/anna.webp', name: 'Anna', place: 'Germany', programme: 'Ayahuasca Plant Dieta' }
 */
export type Film = { src: string | null; poster?: string; name?: string; place?: string; programme?: string; portrait?: boolean };
export type Photo = { src: string | null; alt?: string; caption?: string };
export type Words = { quote: string | null; name?: string; place?: string; programme?: string };

export const FILMS: Film[] = [{ src: null }, { src: null, portrait: true }, { src: null, portrait: true }];
export const PHOTOS: Photo[] = [{ src: null }, { src: null }, { src: null }, { src: null }, { src: null }, { src: null }];
export const WORDS: Words[] = [{ quote: null }, { quote: null }, { quote: null }];
