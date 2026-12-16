import type { Lang } from '../config';
import { DISCOVER, SECTION_SLUGS } from '../data/chapters';

export const languages: Record<Lang, string> = { en: 'English', es: 'Español' };

/** Route slugs are shared between languages; Spanish lives under /es/. */
export const nav = [
  { slug: '', en: 'Home', es: 'Inicio' },
  { slug: 'retreats', en: 'Retreats & Experiences', es: 'Retiros y Experiencias' },
  { slug: 'location', en: 'Into the Amazon', es: 'Hacia la Amazonía' },
  { slug: 'our-story', en: 'Our Story', es: 'Nuestra Historia' },
  { slug: 'the-retreat', en: 'The Retreat', es: 'El Retiro' },
  { slug: 'preparation', en: 'Preparation & Expectations', es: 'Preparación y Expectativas' },
  { slug: 'experiences', en: 'Experiences', es: 'Experiencias' },
  { slug: 'ceremonies', en: 'Our Ceremonies', es: 'Nuestras Ceremonias' },
  { slug: 'accommodation', en: 'Accommodation', es: 'Alojamiento' },
  { slug: 'the-amazon', en: 'The Amazon', es: 'La Amazonía' },
  { slug: 'safety', en: 'Safety & Screening', es: 'Seguridad y Evaluación' },
  { slug: 'films', en: 'Films', es: 'Películas' },
  { slug: 'faq', en: 'FAQ', es: 'Preguntas' },
  { slug: 'gallery', en: 'Gallery', es: 'Galería' },
  { slug: 'testimonials', en: 'Guest Stories', es: 'Historias de Huéspedes' },
  { slug: 'contact', en: 'Contact & Bookings', es: 'Contacto y Reservas' },
  { slug: 'healing-journey', en: 'Healing Journey', es: 'Camino de Sanación' },
  { slug: 'the-journey', en: 'The Journey', es: 'El Viaje' },
] as const;

export const ui = {
  en: {
    menu: 'Menu',
    close: 'Close',
    apply: 'Apply',
    applyLong: 'Begin your application',
    enquire: 'Enquire',
    search: 'Search',
    searchPlaceholder: 'Search the site…',
    searchEmpty: 'No results yet. Try “dieta”, “medication” or “arrival”.',
    searchHint: 'Type to search',
    searchUnavailable: 'Search becomes available once the site is built.',
    whatsapp: 'Chat with us on WhatsApp',
    whatsappMsg: "Hello Sacred Vine, I'd like to know more about your retreats.",
    scroll: 'Scroll',
    skip: 'Skip to content',
    discover: 'Discover',
    readMore: 'Read more',
    play: 'Play film',
    placeholder: 'Placeholder',
    footerLine: 'An invitation to slow down, listen, and return to yourself.',
    footerNav: 'Explore',
    footerContact: 'Contact',
    footerFollow: 'Follow',
    rights: 'All rights reserved.',
    disclaimer:
      'Participation is subject to medical screening. Nothing on this site is medical advice, and we make no claims that ceremonies treat or cure any condition.',
    nextChapter: 'Next chapter',
    language: 'Language',
  },
  es: {
    menu: 'Menú',
    close: 'Cerrar',
    apply: 'Postular',
    applyLong: 'Comienza tu postulación',
    enquire: 'Consultar',
    search: 'Buscar',
    searchPlaceholder: 'Buscar en el sitio…',
    searchEmpty: 'Sin resultados. Prueba “dieta”, “medicación” o “llegada”.',
    searchHint: 'Escribe para buscar',
    searchUnavailable: 'La búsqueda estará disponible cuando el sitio esté publicado.',
    whatsapp: 'Escríbenos por WhatsApp',
    whatsappMsg: 'Hola Sacred Vine, me gustaría saber más sobre sus retiros.',
    scroll: 'Desliza',
    skip: 'Saltar al contenido',
    discover: 'Descubrir',
    readMore: 'Leer más',
    play: 'Ver película',
    placeholder: 'Marcador',
    footerLine: 'Una invitación a ir más despacio, escuchar y volver a ti.',
    footerNav: 'Explorar',
    footerContact: 'Contacto',
    footerFollow: 'Síguenos',
    rights: 'Todos los derechos reservados.',
    disclaimer:
      'La participación está sujeta a evaluación médica. Nada en este sitio es consejo médico y no afirmamos que las ceremonias traten o curen ninguna condición.',
    nextChapter: 'Siguiente capítulo',
    language: 'Idioma',
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

/** Build a URL for a slug in a given language. */
export function href(lang: Lang, slug = '') {
  let clean = slug.replace(/^\/+|\/+$/g, '');
  // Chapters of the long Discover page: /discover#slug (anything after # in `slug` is dropped).
  const base = clean.split('#')[0];
  if (SECTION_SLUGS.has(base)) clean = `${DISCOVER}#${base}`;
  if (lang === 'en') return clean ? `/${clean}` : '/';
  return clean ? `/es/${clean}` : '/es';
}

/** Read the slug (without language prefix) from a pathname. */
export function slugFromPath(pathname: string) {
  return pathname.replace(/^\/(es)(\/|$)/, '/').replace(/^\/+|\/+$/g, '');
}

/** getStaticPaths helper: one entry per language. */
export function langPaths() {
  return [
    { params: { lang: undefined }, props: { lang: 'en' as Lang } },
    { params: { lang: 'es' }, props: { lang: 'es' as Lang } },
  ];
}
