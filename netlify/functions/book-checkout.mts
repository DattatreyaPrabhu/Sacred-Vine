/**
 * POST /api/book-checkout — Book now → pay: creates a Stripe Checkout session for a guest's
 * own booking from /book and returns its URL. Card details (and Apple Pay / Google Pay, PayPal)
 * are entered only on Stripe's own secure page: this site never sees or stores them.
 * The amount is worked out here from src/data/retreats.ts, never taken from the browser.
 * If the screening review finds the retreat is not suitable, the team refunds it in full.
 *  - method "card": the payment methods switched on in the Stripe Dashboard (cards, Apple Pay,
 *    Google Pay…).  - method "paypal": PayPal through Stripe (needs PayPal switched on in the
 *    Stripe Dashboard; Stripe offers it to businesses in the EEA, UK and Switzerland).
 * Needs STRIPE_SECRET_KEY.
 */
import { json, parseBooking, priceFor, siteUrl, stripeKey } from '../lib/offer';
import { PACKAGES, lengthLabel } from '../../src/data/retreats';

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const key = stripeKey();
  if (!key) return json({ error: 'not_configured' }, 503);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const b = parseBooking(body);
  if (!b) return json({ error: 'invalid_booking' }, 400);
  const price = priceFor(b);
  if (!price) return json({ error: 'price_not_set' }, 503);
  const method = body.method === 'paypal' ? 'paypal' : 'card';

  const lang = body.lang === 'es' ? 'es' : 'en';
  const base = siteUrl() + (lang === 'es' ? '/es' : '');
  const pkg = PACKAGES.find((p) => p.slug === b.pkg)!;

  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('client_reference_id', b.ref);
  f.set('success_url', `${base}/book/confirmed?session_id={CHECKOUT_SESSION_ID}`);
  f.set('cancel_url', `${base}/book/payment?ref=${encodeURIComponent(b.ref)}`);
  f.set('locale', lang);
  if (method === 'paypal') f.set('payment_method_types[0]', 'paypal');
  f.set('line_items[0][quantity]', String(b.guests));
  f.set('line_items[0][price_data][currency]', price.currency.toLowerCase());
  f.set('line_items[0][price_data][unit_amount]', String(Math.round(price.perPerson * 100)));
  f.set('line_items[0][price_data][product_data][name]', `${pkg[lang].title} · ${lengthLabel(b.len, lang)}`);
  f.set('line_items[0][price_data][product_data][description]', `${b.ref} · ${b.arrival}`);
  if (price.supplement > 0) {
    f.set('line_items[1][quantity]', String(b.guests));
    f.set('line_items[1][price_data][currency]', price.currency.toLowerCase());
    f.set('line_items[1][price_data][unit_amount]', String(Math.round(price.supplement * 100)));
    f.set('line_items[1][price_data][product_data][name]', lang === 'es' ? 'Suplemento de habitación privada' : 'Private room supplement');
  }
  if (typeof body.email === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) f.set('customer_email', body.email);
  for (const [k, v] of Object.entries({ ref: b.ref, package: b.pkg, length: b.len, guests: String(b.guests), room: b.room, arrival: b.arrival, pay_method: method })) {
    f.set(`metadata[${k}]`, v);
    f.set(`payment_intent_data[metadata][${k}]`, v);
  }
  f.set('payment_intent_data[description]', `Sacred Vine booking ${b.ref}`);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `sv-book-${b.ref}-${method}-${new Date().toISOString().slice(0, 13)}` },
    body: f,
  });
  const data = await res.json();
  if (!res.ok || !data.url) return json({ error: method === 'paypal' && /paypal/i.test(JSON.stringify(data)) ? 'paypal_unavailable' : 'stripe_error' }, 502);
  return json({ url: data.url });
};

export const config = { path: '/api/book-checkout' };
