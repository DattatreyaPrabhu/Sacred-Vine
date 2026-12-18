/**
 * Site-wide settings. Values marked TODO are placeholders until the owner supplies them.
 */
export const SITE = {
  name: 'Sacred Vine',
  tagline: { en: 'Plant Dieta Retreat · Peruvian Amazon', es: 'Retiro de Dieta de Plantas · Amazonía Peruana' },
  // owner, 2026-12-18: one number and one email everywhere on the site
  whatsapp: '51918064067',
  email: 'guerramacedokevin@gmail.com',
  phone: '+51 918 064 067',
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
