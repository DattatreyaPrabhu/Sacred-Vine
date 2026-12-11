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
  location: {
    en: 'Sinchicuy · Amazon River, Peru',
    es: 'Sinchicuy · Río Amazonas, Perú',
  },
  nearestCity: { en: 'Nearest city: Iquitos (IQT)', es: 'Ciudad más cercana: Iquitos (IQT)' },
  social: {
    instagram: '#', // TODO
    youtube: '#', // TODO
  },
};

export type Lang = 'en' | 'es';
