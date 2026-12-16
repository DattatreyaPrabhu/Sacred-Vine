/**
 * Booking offers are signed by Sacred Vine (see /book/admin and offer-sign), so only an
 * approved offer can be paid for. The signature covers every detail that sets the price.
 * Prices always come from src/data/retreats.ts on the server, never from the browser.
 */
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { CLOSED_DATES, LENGTHS, PACKAGES, PRICES, PRIVATE_ROOM_SUPPLEMENT, PRICE_CURRENCY, ROOMS, type LengthId, type PackageSlug } from '../../src/data/retreats';

export type Offer = { ref: string; pkg: PackageSlug; len: LengthId; guests: number; room: 'private' | 'shared'; arrival: string; exp: string };

const env = (k: string) => (globalThis as any).Netlify?.env?.get?.(k) ?? process.env[k];

export type Booking = Omit<Offer, 'exp'>;

/**
 * A guest's own booking from /book (Book now → payment). Not signed: anyone may pay for a
 * booking, but the amount always comes from PRICES here, the arrival must be a real future
 * day that avoids CLOSED_DATES, and the team matches every payment to its booking form
 * (same reference) and screening before the stay is confirmed.
 */
export function parseBooking(o: Record<string, unknown>): Booking | null {
  const b = parseOffer({ ...o, exp: '2000-01-01' });
  if (!b) return null;
  const { exp: _exp, ...rest } = b;
  const days = LENGTHS.find((l) => l.id === rest.len)!.days;
  const today = new Date().toISOString().slice(0, 10);
  if (rest.arrival < today) return null;
  const DAY = 86400000;
  for (let k = 0; k < days; k++) {
    const d = new Date(Date.parse(rest.arrival + 'T00:00:00Z') + k * DAY).toISOString().slice(0, 10);
    if (CLOSED_DATES.some((c) => d >= c.from && d <= c.to)) return null;
  }
  return rest;
}

export function parseOffer(o: Record<string, unknown>): Offer | null {
  const ref = String(o.ref ?? '');
  const pkg = String(o.pkg ?? '') as PackageSlug;
  const len = String(o.len ?? '') as LengthId;
  const guests = Number(o.guests);
  const room = String(o.room ?? '');
  const arrival = String(o.arrival ?? '');
  const exp = String(o.exp ?? '');
  if (!/^SV-\d{6}-[A-Z0-9]{4}$/.test(ref)) return null;
  if (!PACKAGES.some((p) => p.slug === pkg)) return null;
  if (!LENGTHS.some((l) => l.id === len)) return null;
  if (!Number.isInteger(guests) || guests < 1 || guests > ROOMS.count * ROOMS.perRoom) return null;
  if (room !== 'private' && room !== 'shared') return null;
  if (room === 'shared' && guests !== 1) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrival) || !/^\d{4}-\d{2}-\d{2}$/.test(exp)) return null;
  return { ref, pkg, len, guests, room, arrival, exp };
}

const canonical = (o: Offer) => ['v1', o.ref, o.pkg, o.len, o.guests, o.room, o.arrival, o.exp].join('|');

export function signOffer(o: Offer) {
  const secret = env('OFFER_SECRET');
  if (!secret || secret.length < 32) throw new Error('OFFER_SECRET is not set (32+ characters).');
  return createHmac('sha256', secret).update(canonical(o)).digest('base64url');
}

export function verifyOffer(o: Offer, sig: string) {
  try {
    const good = Buffer.from(signOffer(o));
    const given = Buffer.from(String(sig));
    if (good.length !== given.length || !timingSafeEqual(good, given)) return false;
  } catch {
    return false;
  }
  return o.exp >= new Date().toISOString().slice(0, 10); // not expired
}

export function passphraseOk(given: string) {
  const want = env('OFFER_ADMIN_PASSPHRASE');
  if (!want || want.length < 12) return false;
  const a = createHash('sha256').update(String(given)).digest();
  const b = createHash('sha256').update(want).digest();
  return timingSafeEqual(a, b);
}

/** Price in whole currency units, or null while prices are not confirmed. */
export function priceFor(o: Booking) {
  const pp = PRICES[o.pkg][o.len];
  if (pp == null) return null;
  const supp = o.room === 'private' ? PRIVATE_ROOM_SUPPLEMENT : 0;
  if (supp == null) return null;
  return { perPerson: pp, supplement: supp, guests: o.guests, total: (pp + supp) * o.guests, currency: PRICE_CURRENCY };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const siteUrl = () => (env('URL') || 'https://sacred-vine.netlify.app').replace(/\/$/, '');
export const stripeKey = () => env('STRIPE_SECRET_KEY') as string | undefined;
