/**
 * POST /api/offer-sign — used by the team's offer page (/book/admin) to create the signed
 * link sent to a guest after their screening has been reviewed and approved.
 * Needs OFFER_ADMIN_PASSPHRASE and OFFER_SECRET in Netlify environment variables.
 */
import { json, parseOffer, passphraseOk, signOffer } from '../lib/offer';

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  if (!passphraseOk(String(body.passphrase ?? ''))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return json({ error: 'Not authorised' }, 401);
  }
  const offer = parseOffer(body);
  if (!offer) return json({ error: 'Check the offer details' }, 400);
  try {
    const sig = signOffer(offer);
    const q = new URLSearchParams({ ref: offer.ref, pkg: offer.pkg, len: offer.len, guests: String(offer.guests), room: offer.room, arrival: offer.arrival, exp: offer.exp, sig });
    if (body.name) q.set('name', String(body.name).slice(0, 80));
    return json({ query: q.toString() });
  } catch (e) {
    return json({ error: (e as Error).message }, 503);
  }
};

export const config = { path: '/api/offer-sign' };
