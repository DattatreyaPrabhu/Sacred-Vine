/**
 * Retreats & Experiences: packages, lengths of stay, prices and retreat dates.
 *
 * Owner copy (2026-12-10) is used word for word in English. Anything the owner has not yet
 * supplied is a clearly marked placeholder:
 *   - PRICES: null = "price to be confirmed". Set a number (per person, in PRICE_CURRENCY) to show it.
 *   - RETREAT_DATES: SAMPLE dates only, so the booking flow can be seen working. Replace them.
 *   - Itineraries are illustrative outlines, labelled as such on the page.
 * The checkout function (netlify/functions/checkout.mts) reads PRICES from here too, so the
 * amount charged is always worked out on the server, never sent by the browser.
 */
import type { Lang } from '../config';

export type PackageSlug =
  | 'ayahuasca'
  | 'ayahuma'
  | 'bobinsana'
  | 'chiric-sanango'
  | 'plant-wisdom'
  | 'group'
  | 'guided-amazon';
export type InfoSlug = 'whats-included' | 'what-to-bring';
export type LengthId = '5d' | '1w' | '2w';
export type RoomType = 'private' | 'shared';
type ItineraryKind = 'dieta' | 'wisdom' | 'group' | 'guided';

/* ---------------------------------------------------------------- lengths & prices */

export const LENGTHS: { id: LengthId; days: number; nights: number }[] = [
  { id: '5d', days: 5, nights: 4 },
  { id: '1w', days: 7, nights: 6 },
  { id: '2w', days: 14, nights: 13 },
];
export const lengthLabel = (id: LengthId, lang: Lang) =>
  ({
    en: { '5d': '5 day stay', '1w': '1 week stay', '2w': '2 week stay' },
    es: { '5d': 'Estadía de 5 días', '1w': 'Estadía de 1 semana', '2w': 'Estadía de 2 semanas' },
  })[lang][id];

/** TODO (owner): the currency guests pay in. */
export const PRICE_CURRENCY = 'USD';

/**
 * TODO (owner): price per person for each package and length of stay. null = not yet confirmed.
 * Example: ayahuasca: { '5d': 1200, '1w': 1600, '2w': 2900 }
 */
export const PRICES: Record<PackageSlug, Record<LengthId, number | null>> = {
  ayahuasca: { '5d': null, '1w': null, '2w': null },
  ayahuma: { '5d': null, '1w': null, '2w': null },
  bobinsana: { '5d': null, '1w': null, '2w': null },
  'chiric-sanango': { '5d': null, '1w': null, '2w': null },
  'plant-wisdom': { '5d': null, '1w': null, '2w': null },
  group: { '5d': null, '1w': null, '2w': null },
  'guided-amazon': { '5d': null, '1w': null, '2w': null },
};
/** TODO (owner): extra per person for a private room, if any. null = not yet confirmed. 0 = no extra. */
export const PRIVATE_ROOM_SUPPLEMENT: number | null = null;

export function formatPrice(n: number | null, lang: Lang) {
  if (n == null) return lang === 'es' ? '[Precio por confirmar]' : '[Price to be confirmed]';
  return new Intl.NumberFormat(lang === 'es' ? 'es-PE' : 'en-US', { style: 'currency', currency: PRICE_CURRENCY, maximumFractionDigits: 0 }).format(n);
}

/* ---------------------------------------------------------------- accommodation */

/** The retreat has 2 guest rooms; each sleeps at most 2 people. */
export const ROOMS = { count: 2, perRoom: 2 } as const;

/* ---------------------------------------------------------------- booking calendar */

/**
 * Guests choose a length (5 days, 1 week, 2 weeks) and then any free start day on the
 * calendar (/book). A start day is offered only if the whole stay avoids CLOSED_DATES.
 * TODO (owner): the real closed periods (full, private groups, holidays), lead time and range.
 */
export const BOOKING = {
  leadDays: 14, // the earliest arrival is this many days from today
  monthsAhead: 18, // how far ahead guests can book
};
/** SAMPLE ONLY. TODO (owner): replace with real closed or fully booked periods (inclusive). */
export const CLOSED_DATES: { from: string; to: string }[] = [
  { from: '2027-03-08', to: '2027-03-21' },
  { from: '2027-05-24', to: '2027-05-30' },
  { from: '2027-12-20', to: '2028-01-03' },
];

/** One short sentence under the dates title, tailored to each package. */
export const BOOKING_BLURB: Record<PackageSlug, Record<Lang, string>> = {
  ayahuasca: {
    en: 'A healing retreat experience with traditional ayahuasca ceremonies, sacred íkaros, cleansing plant medicines, simple dieta food and integration with the shamans.',
    es: 'Una experiencia de retiro de sanación con ceremonias tradicionales de ayahuasca, ícaros sagrados, plantas medicinales de limpieza, comida de dieta sencilla e integración con los chamanes.',
  },
  ayahuma: {
    en: 'A grounding plant dieta with the ayahuma tree: traditional ceremonies with íkaros, plant baths, simple dieta food, quiet time in nature and integration with the shamans.',
    es: 'Una dieta de arraigo con el árbol de ayahuma: ceremonias tradicionales con ícaros, baños de plantas, comida de dieta sencilla, tiempo de quietud en la naturaleza e integración con los chamanes.',
  },
  bobinsana: {
    en: 'A gentle dieta with bobinsana, the heart plant: ceremonies with íkaros, plant baths, simple dieta food, reflective time in nature and integration with the shamans.',
    es: 'Una dieta serena con bobinsana, la planta del corazón: ceremonias con ícaros, baños de plantas, comida de dieta sencilla, tiempo de reflexión en la naturaleza e integración con los chamanes.',
  },
  'chiric-sanango': {
    en: 'A deep plant dieta with chiric sanango: traditional ceremonies with íkaros, cleansing plant preparations, simple dieta food and integration with the shamans.',
    es: 'Una dieta profunda con chiric sanango: ceremonias tradicionales con ícaros, preparaciones de plantas de limpieza, comida de dieta sencilla e integración con los chamanes.',
  },
  'plant-wisdom': {
    en: 'Learn from Shipibo-Konibo teachers: Amazonian medicinal plants, the meaning of íkaros, Shipibo geometric art, plant baths and walks to meet the plants where they grow.',
    es: 'Aprende con maestros shipibo-konibo: plantas medicinales amazónicas, el significado de los ícaros, el arte geométrico shipibo, baños de plantas y caminatas para conocer las plantas donde crecen.',
  },
  group: {
    en: 'A shared rainforest retreat for your group: opening and closing circles, guided forest walks, cultural learning and a programme shaped together with you.',
    es: 'Un retiro compartido en la selva para tu grupo: círculos de apertura y cierre, caminatas guiadas por el bosque, aprendizaje cultural y un programa diseñado junto contigo.',
  },
  'guided-amazon': {
    en: 'Discover the Amazon: guided rainforest walks, time on the river, a visit to a local village and the retreat’s maloca, gardens and grounds.',
    es: 'Descubre la Amazonía: caminatas guiadas por la selva, tiempo en el río, una visita a una comunidad local y la maloca, los jardines y los terrenos del retiro.',
  },
};

/** TODO (owner): how guests can pay when they arrive (e.g. cash in USD or soles, card). */
export const PAY_ON_ARRIVAL = {
  en: '[How to pay on arrival (cash in USD or soles, card, deadline) to be confirmed by Sacred Vine.]',
  es: '[Cómo pagar a la llegada (efectivo en dólares o soles, tarjeta, plazo) por confirmar por Sacred Vine.]',
};

/* ---------------------------------------------------------------- packages */

type Block =
  | { type: 'list'; title: string; items: string[] }
  | { type: 'groups'; title?: string; items: { t: string; d?: string; list?: string[] }[] }
  | { type: 'note'; text: string };

type Copy = {
  title: string; // e.g. "Ayahuasca Plant Dieta Package"
  short: string; // card title
  tagline: string;
  card: string; // one-line card description
  intro: string[];
  blocks?: Block[];
  closing?: string;
};

export type RetreatPackage = {
  slug: PackageSlug;
  img: string;
  pos: string;
  kind: ItineraryKind;
  en: Copy;
  es: Copy;
};

export const PACKAGES: RetreatPackage[] = [
  {
    slug: 'ayahuasca',
    img: '/media/pillar-ceremonies.webp',
    pos: '50% 45%',
    kind: 'dieta',
    en: {
      title: 'Ayahuasca Plant Dieta Package',
      short: 'Ayahuasca Plant Dieta',
      tagline: 'A journey into the traditional teachings of the Amazonian vine',
      card: 'One of the most recognised plant traditions of the Peruvian Amazon.',
      intro: [
        'The Ayahuasca Plant Dieta offers an opportunity to explore one of the most recognised and significant plant traditions of the Peruvian Amazon.',
        'Within traditional Amazonian practices, the ayahuasca vine is approached as a teacher plant, with its relationship to people understood through ceremony, dieta, traditional songs and guidance from experienced practitioners.',
      ],
    },
    es: {
      title: 'Paquete de Dieta de Ayahuasca',
      short: 'Dieta de Ayahuasca',
      tagline: 'Un viaje a las enseñanzas tradicionales de la liana amazónica',
      card: 'Una de las tradiciones de plantas más reconocidas de la Amazonía peruana.',
      intro: [
        'La Dieta de Ayahuasca ofrece la oportunidad de conocer una de las tradiciones de plantas más reconocidas e importantes de la Amazonía peruana.',
        'Dentro de las prácticas amazónicas tradicionales, la liana de ayahuasca se considera una planta maestra, y su relación con las personas se entiende a través de la ceremonia, la dieta, los cantos tradicionales y la guía de practicantes con experiencia.',
      ],
    },
  },
  {
    slug: 'ayahuma',
    img: '/media/tambo-clearing-1280.webp',
    pos: '50% 40%',
    kind: 'dieta',
    en: {
      title: 'Ayahuma Plant Dieta',
      short: 'Ayahuma Plant Dieta',
      tagline: 'The teachings of the cannonball tree: strength, protection and grounding',
      card: 'Traditionally associated with strength, protection and grounding.',
      intro: [
        'Traditionally associated with strength, protection and grounding, Ayahuma is approached in some lineages as a teacher plant with its own cultural and spiritual significance.',
        'This package offers guests an opportunity to learn about the Ayahuma tree, its traditional place within Amazonian healing, for self-reflection, and experience the ikaros through which the practitioners work with this plant.',
      ],
    },
    es: {
      title: 'Dieta de Ayahuma',
      short: 'Dieta de Ayahuma',
      tagline: 'Las enseñanzas del árbol de ayahuma: fortaleza, protección y arraigo',
      card: 'Tradicionalmente asociada con la fortaleza, la protección y el arraigo.',
      intro: [
        'Tradicionalmente asociada con la fortaleza, la protección y el arraigo, en algunos linajes la Ayahuma se considera una planta maestra con su propio significado cultural y espiritual.',
        'Este paquete ofrece la oportunidad de conocer el árbol de Ayahuma y su lugar tradicional dentro de la sanación amazónica, para la autorreflexión, y de vivir los ícaros con los que los practicantes trabajan con esta planta.',
      ],
    },
  },
  {
    slug: 'bobinsana',
    img: '/media/pillar-safety.webp',
    pos: '63% 50%',
    kind: 'dieta',
    en: {
      title: 'Bobinsana Plant Dieta',
      short: 'Bobinsana Plant Dieta',
      tagline: 'A journey into the teachings of the Heart Plant',
      card: 'The Heart Plant: compassion, emotional openness and connection.',
      intro: [
        'Bobinsana plant, traditionally associated with the heart, emotional connection and sensitivity within some Amazonian plant dieta traditions.',
        'Bobinsana is regarded in certain traditions as a plant teacher associated with compassion, emotional openness and the relationship between people and nature.',
        'This package introduces guests to the traditional knowledge surrounding Bobinsana and the cultural practices through which experienced practitioners develop a relationship with this plant.',
      ],
    },
    es: {
      title: 'Dieta de Bobinsana',
      short: 'Dieta de Bobinsana',
      tagline: 'Un viaje a las enseñanzas de la Planta del Corazón',
      card: 'La Planta del Corazón: compasión, apertura emocional y conexión.',
      intro: [
        'La bobinsana es una planta tradicionalmente asociada con el corazón, la conexión emocional y la sensibilidad dentro de algunas tradiciones amazónicas de dieta de plantas.',
        'En ciertas tradiciones, la bobinsana se considera una planta maestra asociada con la compasión, la apertura emocional y la relación entre las personas y la naturaleza.',
        'Este paquete introduce a los huéspedes en el conocimiento tradicional en torno a la bobinsana y en las prácticas culturales mediante las cuales los practicantes con experiencia desarrollan una relación con esta planta.',
      ],
    },
  },
  {
    slug: 'chiric-sanango',
    img: '/media/pillar-journey.webp',
    pos: '50% 55%',
    kind: 'dieta',
    en: {
      title: 'Chiric Sanango Plant Dieta',
      short: 'Chiric Sanango Plant Dieta',
      tagline: 'Exploring the teachings of a powerful Amazonian plant',
      card: 'A distinctive and demanding teacher plant of certain dieta lineages.',
      intro: [
        'Chiric Sanango is a distinctive Amazonian plant known within certain traditional plant dieta lineages.',
        'Its name is associated with cold sensations, and it is recognised as a demanding teacher plant within some Amazonian traditions.',
      ],
    },
    es: {
      title: 'Dieta de Chiric Sanango',
      short: 'Dieta de Chiric Sanango',
      tagline: 'Explorando las enseñanzas de una poderosa planta amazónica',
      card: 'Una planta maestra singular y exigente de ciertos linajes de dieta.',
      intro: [
        'El chiric sanango es una planta amazónica singular, conocida dentro de ciertos linajes tradicionales de dieta de plantas.',
        'Su nombre se asocia con sensaciones de frío, y en algunas tradiciones amazónicas se la reconoce como una planta maestra exigente.',
      ],
    },
  },
  {
    slug: 'plant-wisdom',
    img: '/media/philosophy-hosts.webp',
    pos: '50% 40%',
    kind: 'wisdom',
    en: {
      title: 'Plant Wisdom Package',
      short: 'Plant Wisdom Package',
      tagline: 'Discover the knowledge, traditions and teachings of the Shipibo-Konibo people',
      card: 'The wider world of Amazonian plant knowledge, with Shipibo-Konibo teachers.',
      intro: [
        'The Plant Wisdom Package is an opportunity to explore the remarkable knowledge of the Shipibo-Konibo people and their longstanding relationship with the Amazon rainforest.',
        'The Shipibo-Konibo have developed an extensive cultural tradition involving medicinal plants, traditional songs, intricate geometric artwork, spiritual practices and knowledge of the natural environment.',
        'This experience offers guests an opportunity to learn directly from appropriately recognised Shipibo-Konibo teachers and traditional practitioners, exploring the different areas of knowledge that have been passed down through generations.',
        'Rather than focusing on one individual plant, this package explores the wider world of Amazonian plant knowledge and the cultural traditions surrounding it.',
      ],
      blocks: [
        {
          type: 'list',
          title: 'What you will learn: traditional plant knowledge',
          items: [
            'Introduction to the Amazonian medicinal plant world.',
            'Different varieties of traditional teacher plants.',
            'What a traditional plant dieta represents.',
            'The importance of discipline, preparation and guidance.',
            'The cultural significance of Icaros.',
            'Plant baths and other traditional practices.',
            'The cultural role of mapacho and ceremonial tobacco.',
            'The use of traditional songs and plant knowledge.',
          ],
        },
        { type: 'note', text: 'This is an opportunity to learn, listen and develop a deeper appreciation for the knowledge held by the people of the Amazon.' },
      ],
    },
    es: {
      title: 'Paquete Sabiduría de las Plantas',
      short: 'Sabiduría de las Plantas',
      tagline: 'Descubre el conocimiento, las tradiciones y las enseñanzas del pueblo shipibo-konibo',
      card: 'El amplio mundo del saber amazónico sobre las plantas, con maestros shipibo-konibo.',
      intro: [
        'El Paquete Sabiduría de las Plantas es una oportunidad para conocer el extraordinario saber del pueblo shipibo-konibo y su antigua relación con la selva amazónica.',
        'Los shipibo-konibo han desarrollado una amplia tradición cultural que abarca plantas medicinales, cantos tradicionales, un intrincado arte geométrico, prácticas espirituales y el conocimiento del entorno natural.',
        'Esta experiencia ofrece la oportunidad de aprender directamente de maestros y practicantes tradicionales shipibo-konibo debidamente reconocidos, explorando los distintos saberes transmitidos de generación en generación.',
        'En lugar de centrarse en una sola planta, este paquete explora el mundo más amplio del conocimiento amazónico de las plantas y las tradiciones culturales que lo rodean.',
      ],
      blocks: [
        {
          type: 'list',
          title: 'Lo que aprenderás: conocimiento tradicional de las plantas',
          items: [
            'Introducción al mundo de las plantas medicinales amazónicas.',
            'Distintas variedades de plantas maestras tradicionales.',
            'Lo que representa una dieta de plantas tradicional.',
            'La importancia de la disciplina, la preparación y la guía.',
            'El significado cultural de los ícaros.',
            'Baños de plantas y otras prácticas tradicionales.',
            'El papel cultural del mapacho y el tabaco ceremonial.',
            'El uso de los cantos tradicionales y el conocimiento de las plantas.',
          ],
        },
        { type: 'note', text: 'Es una oportunidad para aprender, escuchar y valorar más profundamente el conocimiento que guardan los pueblos de la Amazonía.' },
      ],
    },
  },
  {
    slug: 'group',
    img: '/media/philosophy-visitors.webp',
    pos: '50% 35%',
    kind: 'group',
    en: {
      title: 'Specialised Group Retreat Package',
      short: 'Specialised Group Retreat',
      tagline: 'Bring your people together for a shared rainforest experience',
      card: 'Families, friends, couples, siblings and business groups.',
      intro: ['Our Specialised Group Retreat Package is designed for people who wish to experience the Amazon together.'],
      blocks: [
        {
          type: 'groups',
          items: [
            { t: 'Families', d: 'An opportunity for families to spend meaningful time together, reconnect with nature and experience the beauty of the Amazon.' },
            { t: 'Friends', d: 'A shared adventure for friends looking to explore the rainforest, learn about local culture and create lasting memories.' },
            { t: 'Couples', d: 'A retreat experience designed around shared time, nature, reflection and connection.' },
            { t: 'Brothers and sisters', d: 'An opportunity for siblings to travel together, explore the Amazon and enjoy a meaningful shared journey.' },
            { t: 'Entrepreneurs and business groups', d: 'A unique environment for business owners, entrepreneurs and professional groups to step away from everyday routines, reflect on their goals and participate in facilitated discussions and nature-based experiences.' },
          ],
        },
        { type: 'note', text: 'The intention: to create a memorable shared experience where people can spend meaningful time together, enjoy the Amazon rainforest, and work on their personal goals.' },
      ],
    },
    es: {
      title: 'Paquete de Retiro Especial para Grupos',
      short: 'Retiro para Grupos',
      tagline: 'Reúne a los tuyos en una experiencia compartida en la selva',
      card: 'Familias, amigos, parejas, hermanos y grupos de empresa.',
      intro: ['Nuestro Paquete de Retiro Especial para Grupos está pensado para quienes desean vivir la Amazonía juntos.'],
      blocks: [
        {
          type: 'groups',
          items: [
            { t: 'Familias', d: 'Una oportunidad para que las familias compartan tiempo significativo, se reconecten con la naturaleza y vivan la belleza de la Amazonía.' },
            { t: 'Amigos', d: 'Una aventura compartida para amigos que quieren explorar la selva, conocer la cultura local y crear recuerdos duraderos.' },
            { t: 'Parejas', d: 'Una experiencia de retiro pensada en torno al tiempo compartido, la naturaleza, la reflexión y la conexión.' },
            { t: 'Hermanos y hermanas', d: 'Una oportunidad para que los hermanos viajen juntos, exploren la Amazonía y disfruten de un viaje compartido y significativo.' },
            { t: 'Emprendedores y grupos de empresa', d: 'Un entorno único para empresarios, emprendedores y grupos profesionales que desean salir de la rutina, reflexionar sobre sus metas y participar en conversaciones facilitadas y experiencias en la naturaleza.' },
          ],
        },
        { type: 'note', text: 'La intención: crear una experiencia compartida y memorable en la que las personas pasen tiempo significativo juntas, disfruten de la selva amazónica y trabajen en sus metas personales.' },
      ],
    },
  },
  {
    slug: 'guided-amazon',
    img: '/media/pillar-amazon.webp',
    pos: '60% 40%',
    kind: 'guided',
    en: {
      title: 'Guided Amazon Rainforest Experience',
      short: 'Guided Amazon Rainforest Experience',
      tagline: 'Discover the Amazon – its people, rivers, wildlife and extraordinary natural beauty',
      card: 'Rainforest walks, rivers, village life and the retreat grounds.',
      intro: [
        'This package is designed for guests who want to explore the Amazon beyond the retreat grounds, discover the surrounding landscape, experience local village life and develop a deeper appreciation for the people and ecosystems of the region.',
      ],
      blocks: [
        {
          type: 'groups',
          title: 'Your rainforest experience may include',
          items: [
            { t: 'Exploring the Amazon rainforest', list: ['Guided walks through selected rainforest environments.', 'Observing birds, insects and wildlife where naturally encountered.'] },
            { t: 'Amazon river experiences', list: ['Exploring selected waterways and river environments.'] },
            { t: 'Visiting a local village', list: ['Learning about everyday life in the Amazon.'] },
            { t: 'Visiting the retreat centre', list: ['Explore the retreat grounds and surrounding landscape.', 'Visit the maloca and communal spaces.', 'Discover the gardens and outdoor areas.', 'Learn about the vision and development of the retreat.'] },
          ],
        },
        { type: 'note', text: 'This is for those who want an authentic and memorable introduction to the Amazon rainforest, allowing guests to experience its natural beauty, learn about local communities and discover the environment in which our retreat is located.' },
      ],
    },
    es: {
      title: 'Experiencia Guiada en la Selva Amazónica',
      short: 'Experiencia Guiada en la Selva',
      tagline: 'Descubre la Amazonía: su gente, sus ríos, su fauna y su extraordinaria belleza natural',
      card: 'Caminatas por la selva, ríos, vida en la comunidad y el centro de retiro.',
      intro: [
        'Este paquete está pensado para quienes quieren explorar la Amazonía más allá del centro de retiro, descubrir el paisaje que lo rodea, conocer la vida en una comunidad local y valorar más profundamente a las personas y los ecosistemas de la región.',
      ],
      blocks: [
        {
          type: 'groups',
          title: 'Tu experiencia en la selva puede incluir',
          items: [
            { t: 'Explorar la selva amazónica', list: ['Caminatas guiadas por entornos seleccionados de la selva.', 'Observación de aves, insectos y fauna cuando aparecen de forma natural.'] },
            { t: 'Experiencias en el río Amazonas', list: ['Recorrido por cursos de agua y entornos fluviales seleccionados.'] },
            { t: 'Visita a una comunidad local', list: ['Conocer la vida cotidiana en la Amazonía.'] },
            { t: 'Visita al centro de retiro', list: ['Recorrer el centro y el paisaje que lo rodea.', 'Visitar la maloca y los espacios comunes.', 'Descubrir los jardines y las áreas exteriores.', 'Conocer la visión y el desarrollo del retiro.'] },
          ],
        },
        { type: 'note', text: 'Es para quienes desean una introducción auténtica y memorable a la selva amazónica: vivir su belleza natural, conocer a las comunidades locales y descubrir el entorno en el que se encuentra nuestro retiro.' },
      ],
    },
  },
];

export const INFO_CARDS: { slug: InfoSlug; img: string; pos: string; en: { title: string; card: string }; es: { title: string; card: string } }[] = [
  {
    slug: 'whats-included',
    img: '/media/tambo-cabin-1280.webp',
    pos: '50% 50%',
    en: { title: 'What’s included', card: 'Everything provided during your stay, and what is not.' },
    es: { title: 'Qué incluye', card: 'Todo lo que te ofrecemos durante tu estadía, y lo que no.' },
  },
  {
    slug: 'what-to-bring',
    img: '/media/pavilion-cabin-1280.webp',
    pos: '50% 55%',
    en: { title: 'Fun stuff to bring', card: 'Games, books and art for the quiet hours.' },
    es: { title: 'Cosas divertidas para traer', card: 'Juegos, libros y arte para las horas tranquilas.' },
  },
];

export const pkgBySlug = (s: string) => PACKAGES.find((p) => p.slug === s);
export const packageTitle = (s: string, lang: Lang) => pkgBySlug(s)?.[lang].title ?? s;

/* ---------------------------------------------------------------- shared copy */

export const CLOSING = {
  en: 'Come and discover the Amazon: its plants, its people, its wisdom and its extraordinary natural world.',
  es: 'Ven a descubrir la Amazonía: sus plantas, su gente, su sabiduría y su extraordinario mundo natural.',
};

/** Owner copy for "Meet the shamans", shared by every package page. */
export const SHAMANS = {
  en: [
    'Our healers are experienced practitioners of traditional Amazonian medicine who carry knowledge passed down through generations. In their role as guides, they support individuals through ceremonial work, plant medicine practices, and one-on-one guidance rooted in deep respect for nature and Indigenous wisdom.',
    'Shamans work with a range of traditional tools and practices, including sacred songs (íkaros), plant preparations, and energetic cleansing techniques. Their role is to help create a safe and focused ceremonial space, guiding participants through processes of reflection, emotional release, and personal insight.',
    'Each healer brings years of training, often through traditional plant dietas and long periods of apprenticeship within their lineage. This path requires discipline, commitment, and a deep relationship with the natural world and the spiritual traditions of the Amazon.',
    'Their work is not about “curing” or guaranteeing outcomes, but about holding space for transformation, supporting balance, and helping individuals connect more deeply with themselves, nature, and their own healing process.',
  ],
  enPrivate: [
    'Our private sessions offer personalized guidance with experienced traditional healers in a safe, supportive setting. These one-on-one consultations are designed to help you gain clarity, explore personal intentions, and receive deeper insight into your emotional and spiritual path.',
    'Drawing from traditional Amazonian wisdom, each session is tailored to the individual. Whether you are navigating a life transition, seeking greater balance, or looking to integrate past experiences, the focus is on reflection, understanding, and inner alignment.',
    'Many people use these sessions as a way to deepen their connection to themselves and nature, while receiving grounded support on their personal journey.',
    'These sessions are intended for personal growth and self-exploration.',
  ],
  es: [
    'Nuestros sanadores son practicantes con experiencia en la medicina tradicional amazónica que llevan consigo un saber transmitido de generación en generación. Como guías, acompañan a las personas en el trabajo ceremonial, en las prácticas con plantas medicinales y en una orientación personal basada en un profundo respeto por la naturaleza y la sabiduría indígena.',
    'Los chamanes trabajan con diversas herramientas y prácticas tradicionales, como los cantos sagrados (ícaros), las preparaciones de plantas y técnicas de limpieza energética. Su función es ayudar a crear un espacio ceremonial seguro y centrado, y guiar a los participantes en procesos de reflexión, liberación emocional y comprensión personal.',
    'Cada sanador aporta años de formación, a menudo a través de dietas de plantas tradicionales y largos periodos de aprendizaje dentro de su linaje. Este camino exige disciplina, compromiso y una relación profunda con el mundo natural y las tradiciones espirituales de la Amazonía.',
    'Su trabajo no consiste en “curar” ni en garantizar resultados, sino en sostener un espacio para la transformación, favorecer el equilibrio y ayudar a las personas a conectar más profundamente consigo mismas, con la naturaleza y con su propio proceso de sanación.',
  ],
  esPrivate: [
    'Nuestras sesiones privadas ofrecen una guía personalizada con sanadores tradicionales con experiencia, en un entorno seguro y acogedor. Estas consultas individuales están pensadas para ayudarte a ganar claridad, explorar tus intenciones personales y comprender más profundamente tu camino emocional y espiritual.',
    'Basada en la sabiduría tradicional amazónica, cada sesión se adapta a la persona. Ya sea que atravieses una transición vital, busques mayor equilibrio o quieras integrar experiencias pasadas, el enfoque está en la reflexión, la comprensión y la armonía interior.',
    'Muchas personas usan estas sesiones para profundizar su conexión consigo mismas y con la naturaleza, mientras reciben un apoyo sereno en su camino personal.',
    'Estas sesiones están pensadas para el crecimiento personal y el autoconocimiento.',
  ],
};

/* ---------------------------------------------------------------- itineraries (illustrative) */

type Phase = { when: string; t: string; d: string };
export const ITINERARY: Record<ItineraryKind, Record<Lang, Phase[]>> = {
  dieta: {
    en: [
      { when: 'Day 1', t: 'Arrival & welcome', d: 'Pick-up and transfer to the retreat, settling into your room, a welcome circle and an introduction to the dieta, its guidelines and the team.' },
      { when: 'Day 2', t: 'Opening of the dieta', d: 'A personal conversation with the curandero about your intentions, then the dieta plant is offered and your quiet time with it begins.' },
      { when: 'Middle days', t: 'Dieta, ceremony & rest', d: 'Simple dieta meals, rest and solitude in nature, traditional ceremonies with íkaros on set evenings, plant baths and daily check-ins with the team.' },
      { when: 'Final days', t: 'Closing & integration', d: 'The dieta is formally closed, an integration circle helps you reflect on your time, and you receive guidance on the days that follow.' },
      { when: 'Last day', t: 'Departure', d: 'A farewell breakfast and your return transfer.' },
    ],
    es: [
      { when: 'Día 1', t: 'Llegada y bienvenida', d: 'Recogida y traslado al retiro, instalación en tu habitación, círculo de bienvenida e introducción a la dieta, sus pautas y el equipo.' },
      { when: 'Día 2', t: 'Apertura de la dieta', d: 'Una conversación personal con el curandero sobre tus intenciones; luego se ofrece la planta de la dieta y comienza tu tiempo de quietud con ella.' },
      { when: 'Días centrales', t: 'Dieta, ceremonia y descanso', d: 'Comidas sencillas de dieta, descanso y soledad en la naturaleza, ceremonias tradicionales con ícaros en noches señaladas, baños de plantas y seguimiento diario del equipo.' },
      { when: 'Últimos días', t: 'Cierre e integración', d: 'Se cierra formalmente la dieta, un círculo de integración te ayuda a reflexionar sobre tu experiencia y recibes orientación para los días siguientes.' },
      { when: 'Último día', t: 'Partida', d: 'Desayuno de despedida y traslado de regreso.' },
    ],
  },
  wisdom: {
    en: [
      { when: 'Day 1', t: 'Arrival & welcome', d: 'Pick-up and transfer, settling in, and a welcome from the Shipibo-Konibo teachers who will guide your stay.' },
      { when: 'Day 2', t: 'The plant world', d: 'An introduction to Amazonian medicinal plants, teacher plants and what a traditional dieta represents.' },
      { when: 'Middle days', t: 'Songs, art & practice', d: 'Time with the teachers: the cultural significance of íkaros, Shipibo geometric artwork, plant baths, mapacho and ceremonial tobacco, and walks to meet the plants where they grow.' },
      { when: 'Final days', t: 'Listening & reflection', d: 'Sharing circles and open questions, bringing together what you have learned.' },
      { when: 'Last day', t: 'Departure', d: 'A farewell breakfast and your return transfer.' },
    ],
    es: [
      { when: 'Día 1', t: 'Llegada y bienvenida', d: 'Recogida y traslado, instalación y bienvenida de los maestros shipibo-konibo que guiarán tu estadía.' },
      { when: 'Día 2', t: 'El mundo de las plantas', d: 'Introducción a las plantas medicinales amazónicas, las plantas maestras y lo que representa una dieta tradicional.' },
      { when: 'Días centrales', t: 'Cantos, arte y práctica', d: 'Tiempo con los maestros: el significado cultural de los ícaros, el arte geométrico shipibo, los baños de plantas, el mapacho y el tabaco ceremonial, y caminatas para conocer las plantas donde crecen.' },
      { when: 'Últimos días', t: 'Escucha y reflexión', d: 'Círculos para compartir y preguntas abiertas, reuniendo todo lo aprendido.' },
      { when: 'Último día', t: 'Partida', d: 'Desayuno de despedida y traslado de regreso.' },
    ],
  },
  group: {
    en: [
      { when: 'Day 1', t: 'Arrival together', d: 'Group pick-up and transfer, settling in and an opening circle to share what the group would like from its time here.' },
      { when: 'Day 2', t: 'Into the forest', d: 'A guided rainforest walk and time by the river, getting to know the land and each other away from everyday routines.' },
      { when: 'Middle days', t: 'Shared experiences', d: 'A programme shaped with your group: nature-based experiences, cultural learning, facilitated discussions and, where chosen and suitable, traditional ceremony.' },
      { when: 'Final days', t: 'Reflection & goals', d: 'Closing circles to reflect together and take your intentions home.' },
      { when: 'Last day', t: 'Departure', d: 'A farewell breakfast and your return transfer.' },
    ],
    es: [
      { when: 'Día 1', t: 'Llegada juntos', d: 'Recogida y traslado del grupo, instalación y un círculo de apertura para compartir lo que el grupo desea de su tiempo aquí.' },
      { when: 'Día 2', t: 'Hacia el bosque', d: 'Una caminata guiada por la selva y tiempo junto al río, conociendo la tierra y a los demás lejos de la rutina.' },
      { when: 'Días centrales', t: 'Experiencias compartidas', d: 'Un programa diseñado con tu grupo: experiencias en la naturaleza, aprendizaje cultural, conversaciones facilitadas y, si se elige y es adecuado, ceremonia tradicional.' },
      { when: 'Últimos días', t: 'Reflexión y metas', d: 'Círculos de cierre para reflexionar juntos y llevar sus intenciones a casa.' },
      { when: 'Último día', t: 'Partida', d: 'Desayuno de despedida y traslado de regreso.' },
    ],
  },
  guided: {
    en: [
      { when: 'Day 1', t: 'Arrival & the retreat', d: 'Pick-up and transfer, then a tour of the retreat grounds, the maloca, gardens and communal spaces.' },
      { when: 'Day 2', t: 'The forest', d: 'Guided walks through selected rainforest environments, watching for birds, insects and wildlife.' },
      { when: 'Middle days', t: 'Rivers & village life', d: 'Time on the waterways, and a visit to a local village to learn about everyday life in the Amazon.' },
      { when: 'Final days', t: 'The vision', d: 'Learning about the vision and development of the retreat, and free time to enjoy the landscape.' },
      { when: 'Last day', t: 'Departure', d: 'A farewell breakfast and your return transfer.' },
    ],
    es: [
      { when: 'Día 1', t: 'Llegada y el retiro', d: 'Recogida y traslado, y un recorrido por el centro, la maloca, los jardines y los espacios comunes.' },
      { when: 'Día 2', t: 'El bosque', d: 'Caminatas guiadas por entornos seleccionados de la selva, observando aves, insectos y fauna.' },
      { when: 'Días centrales', t: 'Ríos y vida en la comunidad', d: 'Tiempo en los cursos de agua y una visita a una comunidad local para conocer la vida cotidiana en la Amazonía.' },
      { when: 'Últimos días', t: 'La visión', d: 'Conocer la visión y el desarrollo del retiro, y tiempo libre para disfrutar del paisaje.' },
      { when: 'Último día', t: 'Partida', d: 'Desayuno de despedida y traslado de regreso.' },
    ],
  },
};

/* ---------------------------------------------------------------- included / to bring */

export const INCLUDED = {
  en: {
    groups: [
      { t: 'Your room', items: ['Comfortable beds and mattresses', 'Quality pillows and bedding', 'Mosquito nets', 'Bedside tables', 'Power outlets', 'Towels and spare linen', 'Mirrors'] },
      { t: 'Bathroom & hygiene', items: ['Private bathroom', 'Toilet', 'Shower', 'Handwashing stations', 'Soap and hand sanitiser', 'Toilet paper', 'Towels', 'Waste bins'] },
      { t: 'Care & guidance', items: ['Pick-up and drop-off information', 'Assistance with luggage', 'Help organising transport', 'Meals', 'Refrigeration and freezer', 'Relaxation areas', 'Group meeting space', 'Suitable maloca structure', 'Guidance from shamans', 'Guest screening', 'Reliable communications'] },
    ],
    notTitle: 'What’s not included',
    not: ['No hot showers', 'No Wi-Fi: a hotspot only', 'Clothes are hand-washed and dried', 'No power points: phones are charged at the generator'],
  },
  es: {
    groups: [
      { t: 'Tu habitación', items: ['Camas y colchones cómodos', 'Almohadas y ropa de cama de calidad', 'Mosquiteros', 'Mesitas de noche', 'Tomas de corriente', 'Toallas y ropa de cama de repuesto', 'Espejos'] },
      { t: 'Baño e higiene', items: ['Baño privado', 'Inodoro', 'Ducha', 'Lavamanos', 'Jabón y desinfectante de manos', 'Papel higiénico', 'Toallas', 'Papeleras'] },
      { t: 'Cuidado y guía', items: ['Información de recogida y traslado', 'Ayuda con el equipaje', 'Ayuda para organizar el transporte', 'Comidas', 'Refrigerador y congelador', 'Zonas de descanso', 'Espacio de reunión grupal', 'Maloca adecuada', 'Guía de los chamanes', 'Evaluación de los huéspedes', 'Comunicaciones fiables'] },
    ],
    notTitle: 'Qué no incluye',
    not: ['Sin duchas de agua caliente', 'Sin wifi: solo punto de acceso móvil', 'La ropa se lava y se seca a mano', 'Sin enchufes: los teléfonos se cargan en el generador'],
  },
};

export const TO_BRING = {
  en: [
    { t: 'Board games', d: 'For slow afternoons and rainy evenings.' },
    { t: 'Chess', d: 'A quiet game for two on the deck.' },
    { t: 'Card games', d: 'Light, small and easy to share.' },
    { t: 'Books', d: 'The ones you never find time for at home.' },
    { t: 'Drawing books', d: 'Sketch the plants, the river, the light.' },
    { t: 'Journaling', d: 'A notebook for your thoughts and dreams.' },
    { t: 'Art', d: 'Pencils, watercolours, anything that helps you create.' },
  ],
  es: [
    { t: 'Juegos de mesa', d: 'Para tardes tranquilas y noches de lluvia.' },
    { t: 'Ajedrez', d: 'Un juego sereno para dos en la terraza.' },
    { t: 'Juegos de cartas', d: 'Ligeros, pequeños y fáciles de compartir.' },
    { t: 'Libros', d: 'Esos para los que nunca encuentras tiempo en casa.' },
    { t: 'Cuadernos de dibujo', d: 'Dibuja las plantas, el río, la luz.' },
    { t: 'Diario', d: 'Un cuaderno para tus pensamientos y sueños.' },
    { t: 'Arte', d: 'Lápices, acuarelas, todo lo que te ayude a crear.' },
  ],
};

/* ---------------------------------------------------------------- agreement & payment */

/** TODO (owner): full terms, cancellation policy and bank details, reviewed by a professional. */
export const POLICIES = {
  en: {
    terms: [
      'Your place is confirmed once this agreement is accepted and payment is received.',
      'Participation remains subject to your screening, and to you telling us about any change in your health or medication before your stay.',
      '[Full booking terms and conditions to be supplied by Sacred Vine.]',
    ],
    cancellation: [
      '[Cancellation and refund policy to be supplied by Sacred Vine, for example: notice periods, refund amounts, transfers to other dates.]',
      'If Sacred Vine has to decline or cancel your participation for safety reasons, [refund terms to be confirmed].',
    ],
    safety: [
      'You have completed the suitability screening truthfully and in full.',
      'You will follow the preparation guidance, including the dieta and any medication advice from your own doctor.',
      'You may decline any practice at any time, and the team may pause or end your participation if your safety requires it.',
    ],
  },
  es: {
    terms: [
      'Tu lugar se confirma cuando aceptas este acuerdo y recibimos el pago.',
      'La participación sigue sujeta a tu evaluación y a que nos informes de cualquier cambio en tu salud o medicación antes de tu estadía.',
      '[Términos y condiciones completos de la reserva por aportar por Sacred Vine.]',
    ],
    cancellation: [
      '[Política de cancelación y reembolso por aportar por Sacred Vine, por ejemplo: plazos de aviso, importes de reembolso, cambios de fecha.]',
      'Si Sacred Vine tiene que rechazar o cancelar tu participación por motivos de seguridad, [condiciones de reembolso por confirmar].',
    ],
    safety: [
      'Has completado la evaluación de idoneidad de forma veraz y completa.',
      'Seguirás la guía de preparación, incluida la dieta y cualquier indicación sobre medicamentos de tu propio médico.',
      'Puedes rechazar cualquier práctica en cualquier momento, y el equipo puede pausar o terminar tu participación si tu seguridad lo requiere.',
    ],
  },
};

/** TODO (owner): bank transfer details. Shown only on the payment page. */
export const BANK = {
  accountName: '[Account name]',
  bank: '[Bank name]',
  iban: '[IBAN / account number]',
  swift: '[SWIFT / BIC]',
};

/** Days a booking offer stays valid after it is issued. TODO (owner): confirm. */
export const OFFER_VALID_DAYS = 7;
