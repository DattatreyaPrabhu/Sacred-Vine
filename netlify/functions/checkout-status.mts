/**
 * GET /api/checkout-status?session_id=cs_... — asks Stripe whether a Checkout session was
 * paid, so the confirmation page only says "confirmed" for a real payment.
 * Returns booking details only, never card or contact details.
 */
import { json, stripeKey } from '../lib/offer';

export default async (req: Request) => {
  const key = stripeKey();
  if (!key) return json({ error: 'not_configured' }, 503);
  const id = new URL(req.url).searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({ error: 'invalid_session' }, 400);
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) return json({ error: 'not_found' }, 404);
  const s = await res.json();
  const m = s.metadata || {};
  return json({
    paid: s.payment_status === 'paid',
    ref: m.ref, pkg: m.package, len: m.length, guests: Number(m.guests), room: m.room, arrival: m.arrival,
    amount: (s.amount_total ?? 0) / 100, currency: String(s.currency || '').toUpperCase(),
    name: s.customer_details?.name || '',
  });
};

export const config = { path: '/api/checkout-status' };
