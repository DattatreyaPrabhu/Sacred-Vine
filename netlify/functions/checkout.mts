/**
 * POST /api/checkout — creates a Stripe Checkout session for an approved (signed) offer and
 * returns its URL. Card details are entered only on Stripe's own secure page: this site never
 * sees or stores card numbers. The amount is worked out here from src/data/retreats.ts.
 * Payment methods (cards, Apple Pay, Google Pay, and instalment methods such as Klarna where
 * offered) are switched on in the Stripe Dashboard. Needs STRIPE_SECRET_KEY and OFFER_SECRET.
 */
import { json, parseOffer, priceFor, siteUrl, stripeKey, verifyOffer } from '../lib/offer';
import { PACKAGES, lengthLabel } from '../../src/data/retreats';

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const key = stripeKey();
  if (!key) return json({ error: 'not_configured' }, 503);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const offer = parseOffer(body);
  if (!offer || !verifyOffer(offer, String(body.sig ?? ''))) return json({ error: 'invalid_offer' }, 403);
  const price = priceFor(offer);
  if (!price) return json({ error: 'price_not_set' }, 503);

  const lang = body.lang === 'es' ? 'es' : 'en';
  const base = siteUrl() + (lang === 'es' ? '/es' : '');
  const pkg = PACKAGES.find((p) => p.slug === offer.pkg)!;
  const back = new URLSearchParams({ ref: offer.ref, pkg: offer.pkg, len: offer.len, guests: String(offer.guests), room: offer.room, arrival: offer.arrival, exp: offer.exp, sig: String(body.sig), accepted: '1' });

  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('client_reference_id', offer.ref);
  f.set('success_url', `${base}/book/confirmed?session_id={CHECKOUT_SESSION_ID}`);
  f.set('cancel_url', `${base}/book/payment?${back}`);
  f.set('locale', lang);
  f.set('line_items[0][quantity]', String(offer.guests));
  f.set('line_items[0][price_data][currency]', price.currency.toLowerCase());
  f.set('line_items[0][price_data][unit_amount]', String(Math.round(price.perPerson * 100)));
  f.set('line_items[0][price_data][product_data][name]', `${pkg[lang].title} · ${lengthLabel(offer.len, lang)}`);
  f.set('line_items[0][price_data][product_data][description]', `${offer.ref} · ${offer.arrival}`);
  if (price.supplement > 0) {
    f.set('line_items[1][quantity]', String(offer.guests));
    f.set('line_items[1][price_data][currency]', price.currency.toLowerCase());
    f.set('line_items[1][price_data][unit_amount]', String(Math.round(price.supplement * 100)));
    f.set('line_items[1][price_data][product_data][name]', lang === 'es' ? 'Suplemento de habitación privada' : 'Private room supplement');
  }
  if (typeof body.email === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) f.set('customer_email', body.email);
  for (const [k, v] of Object.entries({ ref: offer.ref, package: offer.pkg, length: offer.len, guests: String(offer.guests), room: offer.room, arrival: offer.arrival })) {
    f.set(`metadata[${k}]`, v);
    f.set(`payment_intent_data[metadata][${k}]`, v);
  }
  f.set('payment_intent_data[description]', `Sacred Vine booking ${offer.ref}`);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `sv-${offer.ref}-${String(body.sig).slice(0, 24)}-${new Date().toISOString().slice(0, 13)}` },
    body: f,
  });
  const data = await res.json();
  if (!res.ok || !data.url) return json({ error: 'stripe_error' }, 502);
  return json({ url: data.url });
};

export const config = { path: '/api/checkout' };
