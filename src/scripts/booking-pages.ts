/**
 * Payment (/book/payment), confirmation with travel & preparation (/book/confirmed), and the
 * team's signed custom offers (/book/offer).
 *
 * The booking comes from:
 *  - payment: the booking just made with Book now on this device (?ref=), never the screening;
 *  - after paying online, Stripe's ?session_id (checked on the server: /api/checkout-status);
 *  - after choosing to pay on arrival, ?ref=…&method=arrival;
 *  - offer: a signed link from Sacred Vine (?ref&pkg&len&guests&room&arrival&exp&sig[&name]);
 *  - ?preview=1: an example from this device's booking, always labelled and never payable.
 */
import { navigate } from 'astro:transitions/client';

type Data = {
  page: 'offer' | 'payment' | 'confirmed'; lang: string; locale: string; currency: string; supplement: number | null; validDays: number;
  prices: Record<string, Record<string, number | null>>; titles: Record<string, string>;
  lengths: Record<string, { days: number; nights: number; label: string }>; base: string;
  s: Record<string, string>; contact?: { email: string; phone: string; whatsapp: string };
};
type Booking = { ref: string; pkg: string; len: string; guests: number; room: string; arrival: string; exp?: string; sig?: string; name?: string; email?: string };

const KEYS = ['ref', 'pkg', 'len', 'guests', 'room', 'arrival', 'exp', 'sig', 'name'] as const;

function init() {
  const el = document.getElementById('bk-data');
  if (!el) return;
  const D: Data = JSON.parse(el.textContent || '{}');
  const q = new URLSearchParams(location.search);
  const showEl = (name: string, on = true) => document.querySelectorAll(`[data-show="${name}"]`).forEach((n) => n.classList.toggle('hidden', !on));
  const today = new Date().toISOString().slice(0, 10);

  const fromQuery = (): Booking | null => {
    if (!q.get('ref') || !q.get('sig')) return null;
    return { ref: q.get('ref')!, pkg: q.get('pkg') || '', len: q.get('len') || '', guests: Number(q.get('guests')) || 1, room: q.get('room') || 'private', arrival: q.get('arrival') || '', exp: q.get('exp') || '', sig: q.get('sig')!, name: q.get('name') || '' };
  };
  const fromStore = (): Booking | null => {
    try {
      const s = JSON.parse(localStorage.getItem('sv-booking') || 'null');
      if (!s) return null;
      const exp = new Date(Date.now() + D.validDays * 86400000).toISOString().slice(0, 10);
      return { ref: s.ref, pkg: s.package, len: s.length || '1w', guests: s.guests || 1, room: s.room || 'private', arrival: s.arrival, exp, name: s.name };
    } catch {
      return null;
    }
  };
  /** The booking made with Book now on this device (no screening answers are ever stored). */
  const fromStoreFull = (): Booking | null => {
    try {
      const s = JSON.parse(localStorage.getItem('sv-booking') || 'null');
      if (!s || !s.ref || !s.length) return null;
      return { ref: s.ref, pkg: s.package, len: s.length, guests: s.guests || 1, room: s.room || 'private', arrival: s.arrival, name: s.name, email: s.email };
    } catch {
      return null;
    }
  };
  const fmt = (iso: string) => (iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString(D.locale, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—');
  const money = (n: number) => new Intl.NumberFormat(D.locale, { style: 'currency', currency: D.currency, maximumFractionDigits: 0 }).format(n);
  const departure = (b: Booking) => {
    const l = D.lengths[b.len];
    if (!l || !b.arrival) return '';
    return new Date(new Date(b.arrival + 'T00:00:00Z').getTime() + (l.days - 1) * 86400000).toISOString().slice(0, 10);
  };
  const price = (b: Booking) => {
    const pp = D.prices[b.pkg]?.[b.len];
    const supp = b.room === 'private' ? D.supplement : 0;
    if (pp == null || supp == null) return D.s.tbc;
    const total = (pp + supp) * b.guests;
    const parts = `${money(pp)} ${D.s.perPerson}${supp ? ` + ${money(supp)} ${D.s.supplement}` : ''} × ${b.guests}`;
    return `${D.s.total} ${money(total)} (${parts})`;
  };
  const fill = (b: Booking, extra: Record<string, string> = {}) => {
    const l = D.lengths[b.len];
    const v: Record<string, string> = {
      ref: b.ref || '—',
      name: b.name || '—',
      pkg: D.titles[b.pkg] || '—',
      arrival: fmt(b.arrival),
      departure: fmt(departure(b)),
      duration: l ? `${l.label} · ${l.days} ${D.s.days} / ${l.nights} ${D.s.nights}` : '—',
      room: b.room === 'shared' ? D.s.shared : D.s.private,
      guests: `${b.guests} ${b.guests === 1 ? D.s.guest : D.s.guests}`,
      price: price(b),
      valid: b.exp ? fmt(b.exp) : '—',
      ...extra,
    };
    document.querySelectorAll<HTMLElement>('[data-f]').forEach((n) => {
      const k = n.dataset.f!;
      if (k in v) n.textContent = v[k];
    });
  };
  const carry = (b: Booking, extra: Record<string, string> = {}) => {
    const p = new URLSearchParams();
    if (b.sig) KEYS.forEach((k) => { const x = (b as any)[k]; if (x !== undefined && x !== '') p.set(k, String(x)); });
    else p.set('preview', '1');
    Object.entries(extra).forEach(([k, x]) => p.set(k, x));
    return p.toString();
  };

  /* ---------------- offer ---------------- */
  if (D.page === 'offer') {
    const signed = fromQuery();
    const b = signed || (q.get('preview') ? fromStore() : null);
    const form = document.querySelector<HTMLFormElement>('[data-offer-form]')!;
    if (!b) { showEl('invalid'); form.classList.add('hidden'); return; }
    fill(b);
    if (!signed) showEl('preview');
    if (signed && b.exp && b.exp < today) { showEl('expired'); form.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled = true; }
    const alertBox = form.querySelector<HTMLElement>('[data-alert]')!;
    form.addEventListener('change', (e) => (e.target as HTMLElement).closest('label')?.removeAttribute('aria-invalid'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const missing: string[] = [];
      form.querySelectorAll<HTMLInputElement>('input[required]').forEach((i) => {
        const ok = i.type === 'checkbox' ? i.checked : i.value.trim().length > 1;
        const target = i.type === 'checkbox' ? i.closest('label')! : i;
        target.toggleAttribute('aria-invalid', !ok);
        if (!ok) missing.push((i.closest('label')?.textContent || form.querySelector(`label[for="${i.id}"]`)?.textContent || '').replace('*', '').trim());
      });
      if (missing.length) {
        alertBox.className = 'bk-alert';
        alertBox.innerHTML = `<span aria-hidden="true">⚠</span><div><p class="font-medium">${alertBox.dataset.missing}</p><ul class="mt-2 list-disc pl-5">${missing.map((m) => `<li>${m.replace(/</g, '&lt;')}</li>`).join('')}</ul></div>`;
        alertBox.focus();
        return;
      }
      location.href = `${D.base}/book/payment?${carry(b, { accepted: '1' })}`;
    });
    return;
  }

  /* ---------------- payment (straight after Book now) ---------------- */
  if (D.page === 'payment') {
    const ref = q.get('ref');
    const stored = fromStoreFull();
    const b = stored && (!ref || stored.ref === ref) ? stored : null;
    const isPreview = !ref && !!q.get('preview');
    if (!b) { showEl('invalid'); document.querySelector('[data-pay]')?.classList.add('hidden'); return; }
    fill(b);
    if (isPreview) showEl('preview');
    const panels = document.querySelectorAll<HTMLElement>('[data-method]');
    const msg = document.querySelector<HTMLElement>('[data-pay-msg]')!;
    const say = (text: string) => { msg.textContent = text; msg.classList.remove('hidden'); };
    document.querySelectorAll<HTMLInputElement>('input[name="method"]').forEach((r) =>
      r.addEventListener('change', () => { msg.classList.add('hidden'); panels.forEach((p) => (p.hidden = p.dataset.method !== r.value)); }),
    );

    document.querySelectorAll<HTMLButtonElement>('[data-pay-online]').forEach((btn) => btn.addEventListener('click', async () => {
      if (isPreview) { say(document.querySelector('[data-show="preview"]')?.textContent || ''); return; }
      const label = btn.querySelector('span')!;
      const original = label.textContent;
      btn.disabled = true;
      label.textContent = btn.dataset.redirect || '…';
      try {
        const res = await fetch('/api/book-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref: b.ref, pkg: b.pkg, len: b.len, guests: b.guests, room: b.room, arrival: b.arrival, email: b.email, method: btn.dataset.payOnline, lang: D.lang }),
        });
        const out = await res.json().catch(() => ({}));
        if (res.ok && out.url) { location.href = out.url; return; }
        const e = out.error;
        say(e === 'price_not_set' ? msg.dataset.priceNotSet! : e === 'paypal_unavailable' ? msg.dataset.paypalNa! : e === 'invalid_booking' ? msg.dataset.invalid! : e === 'stripe_error' ? msg.dataset.failed! : msg.dataset.notReady!);
      } catch {
        say(msg.dataset.notReady!);
      }
      btn.disabled = false;
      label.textContent = original;
    }));

    const arrForm = document.querySelector<HTMLFormElement>('[data-pay-arrival]');
    arrForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isPreview) { say(document.querySelector('[data-show="preview"]')?.textContent || ''); return; }
      (arrForm.elements.namedItem('reference') as HTMLInputElement).value = b.ref;
      (arrForm.elements.namedItem('guest_name') as HTMLInputElement).value = b.name || '';
      (arrForm.elements.namedItem('email') as HTMLInputElement).value = b.email || '';
      const btn = arrForm.querySelector<HTMLButtonElement>('button[type=submit]')!;
      const label = btn.querySelector('span')!;
      const original = label.textContent;
      btn.disabled = true;
      label.textContent = arrForm.dataset.sending || '…';
      try {
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(arrForm) as any).toString() });
        if (!res.ok) throw new Error(String(res.status));
        navigate(`${D.base}/book/confirmed?ref=${encodeURIComponent(b.ref)}&method=arrival`);
      } catch {
        say(arrForm.dataset.error || '');
        btn.disabled = false;
        label.textContent = original;
      }
    });
    return;
  }

  /* ---------------- confirmation, travel & preparation ---------------- */
  if (D.page === 'confirmed') {
    const labels = JSON.parse(document.querySelector<HTMLElement>('[data-status-labels]')?.dataset.statusLabels || '{}');
    const greet = (name?: string) => {
      const first = (name || '').trim().split(/\s+/)[0];
      if (!first) return;
      const f = document.querySelector<HTMLElement>('[data-f="first"]');
      if (f) f.textContent = first;
      showEl('hello');
    };
    const ready = (b: Booking, extra: Record<string, string>) => { fill(b, extra); greet(b.name); calendar(b); };
    const session = q.get('session_id');
    if (session) {
      showEl('checking');
      fetch(`/api/checkout-status?session_id=${encodeURIComponent(session)}`)
        .then((r) => r.json())
        .then((s) => {
          showEl('checking', false);
          if (!s.paid) { showEl('unpaid'); return; }
          showEl('paid');
          const local = fromStoreFull();
          ready({ ref: s.ref, pkg: s.pkg, len: s.len, guests: s.guests, room: s.room, arrival: s.arrival, name: s.name || (local && local.ref === s.ref ? local.name : '') }, {
            status: labels.paid,
            price: `${D.s.total} ${new Intl.NumberFormat(D.locale, { style: 'currency', currency: s.currency || D.currency }).format(s.amount)}`,
          });
        })
        .catch(() => { showEl('checking', false); showEl('unpaid'); });
    } else {
      const b = fromStoreFull() || fromStore();
      if (!b) showEl('preview');
      else if (q.get('method') === 'arrival' && q.get('ref') === b.ref) { showEl('arrival'); ready(b, { status: labels.arrival }); }
      else { showEl('preview'); ready(b, { status: labels.preview }); }
    }
    packing();
  }

  /* add to calendar: an .ics file (Apple, Outlook) and a Google Calendar link */
  function calendar(b: Booking) {
    const wrap = document.querySelector<HTMLElement>('[data-cal-wrap]');
    const dep = departure(b);
    if (!wrap || !b.arrival || !dep) return;
    const title = `${wrap.dataset.calEvent} · ${D.titles[b.pkg] || ''}`.trim();
    const where = 'Sinchicuy, Amazon River, Loreto, Peru';
    const details = `${b.ref}${D.contact ? ` · ${D.contact.email}` : ''}`;
    const ymd = (s: string) => s.replace(/-/g, '');
    const endEx = ymd(new Date(Date.parse(dep + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10));
    const g = new URL('https://calendar.google.com/calendar/render');
    g.searchParams.set('action', 'TEMPLATE');
    g.searchParams.set('text', title);
    g.searchParams.set('dates', `${ymd(b.arrival)}/${endEx}`);
    g.searchParams.set('location', where);
    g.searchParams.set('details', details);
    wrap.querySelector<HTMLAnchorElement>('[data-cal-google]')!.href = g.toString();
    wrap.querySelector<HTMLButtonElement>('[data-cal-ics]')!.onclick = () => {
      const esc = (x: string) => x.replace(/([,;\\])/g, '\\$1');
      const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sacred Vine//Booking//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        `UID:${b.ref}@sacredvine`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
        `DTSTART;VALUE=DATE:${ymd(b.arrival)}`, `DTEND;VALUE=DATE:${endEx}`,
        `SUMMARY:${esc(title)}`, `LOCATION:${esc(where)}`, `DESCRIPTION:${esc(details)}`,
        'END:VEVENT', 'END:VCALENDAR',
      ].join('\r\n');
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `sacred-vine-${b.ref}.ics` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };
  }

  /* the packing checklist remembers its ticks on this device */
  function packing() {
    const KEY = 'sv-packing';
    const boxes = [...document.querySelectorAll<HTMLInputElement>('[data-pack-item]')];
    if (!boxes.length) return;
    let saved: string[] = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch {}
    boxes.forEach((x) => (x.checked = saved.includes(x.dataset.packItem!)));
    const count = document.querySelector<HTMLElement>('[data-pack-count]');
    const bar = document.querySelector<HTMLElement>('[data-pack-bar]');
    const update = () => {
      const on = boxes.filter((x) => x.checked);
      if (count) count.textContent = String(on.length);
      if (bar) bar.style.width = `${(on.length / boxes.length) * 100}%`;
      try { localStorage.setItem(KEY, JSON.stringify(on.map((x) => x.dataset.packItem))); } catch {}
    };
    boxes.forEach((x) => x.addEventListener('change', update));
    update();
  }
}

document.addEventListener('astro:page-load', init);
