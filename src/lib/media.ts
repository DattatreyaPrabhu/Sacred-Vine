/** Responsive srcset for photos in /public/media, exported at 800/1280/2000 widths. */
export const PHOTO_WIDTHS = [800, 1280, 2000] as const;
export const photoSrc = (name: string, w = 1280) => `/media/${name}-${w}.webp`;
export const photoSrcset = (name: string) => PHOTO_WIDTHS.map((w) => `${photoSrc(name, w)} ${w}w`).join(', ');

/** The photos that drift behind the whole site. Add names here to extend the backdrop. */
export const BACKDROP_PHOTOS = ['tambo-clearing', 'pavilion-cabin', 'tambo-cabin'];
