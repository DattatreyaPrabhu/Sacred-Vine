/**
 * Site-wide settings. Values marked TODO are placeholders until the owner supplies them.
 */
export const SITE = {
  name: 'Sacred Vine',
  tagline: { en: 'Plant Dieta Retreat · Peruvian Amazon', es: 'Retiro de Dieta de Plantas · Amazonía Peruana' },
  // TODO: real WhatsApp number in international format, digits only (e.g. 51987654321)
  whatsapp: '51900000000',
  // TODO: real contact email
  email: 'hello@sacredvine.example',
  // TODO: real phone number for display
  phone: '+51 900 000 000',
  // TODO: confirm exact location
  location: {
    en: 'Private reserve · Peruvian Amazon',
    es: 'Reserva privada · Amazonía peruana',
  },
  nearestCity: { en: 'Nearest city to be confirmed', es: 'Ciudad más cercana por confirmar' },
  social: {
    instagram: '#', // TODO
    youtube: '#', // TODO
  },
};

export type Lang = 'en' | 'es';
