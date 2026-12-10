/**
 * Booking offer (/book/offer), payment (/book/payment) and confirmation (/book/confirmed).
 *
 * The booking comes from, in order:
 *  - a signed offer link from Sacred Vine (?ref&pkg&len&guests&room&arrival&exp&sig[&name]),
 *  - after card payment, Stripe's ?session_id (checked on the server: /api/checkout-status),
 *  - ?preview=1: an example built from the non-sensitive summary of the guest's own enquiry
 *    on this device, always labelled as a preview and never payable.
 */
type Data = {
  page: 'offer' | 'payment' | 'confirmed'; lang: string; locale: string; currency: string; supplement: number | null; validDays: number;
  prices: Record<string, Record<string, number | null>>; titles: Record<string, string>;
  lengths: Record<string, { days: number; nights: number; label: string }>; base: string;
  s: Record<string, string>;
};
type Booking = { ref: string; pkg: string; len: string; guests: number; room: string; arrival: string; exp?: string; sig?: string; name?: string };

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

  /* ---------------- payment ---------------- */
  if (D.page === 'payment') {
    const signed = fromQuery();
    const b = signed || (q.get('preview') ? fromStore() : null);
    if (!b) { showEl('invalid'); document.querySelector('[data-pay]')?.classList.add('hidden'); return; }
    fill(b);
    if (!signed) showEl('preview');
    const panels = document.querySelectorAll<HTMLElement>('[data-method]');
    document.querySelectorAll<HTMLInputElement>('input[name="method"]').forEach((r) =>
      r.addEventListener('change', () => panels.forEach((p) => (p.hidden = p.dataset.method !== r.value))),
    );
    const bankLink = document.querySelector<HTMLAnchorElement>('[data-pay-bank]');
    if (bankLink) bankLink.href = `${D.base}/book/confirmed?${carry(b, { method: 'bank' })}`;

    const btn = document.querySelector<HTMLButtonElement>('[data-pay-card]')!;
    const msg = document.querySelector<HTMLElement>('[data-pay-msg]')!;
    const say = (text: string) => { msg.textContent = text; msg.classList.remove('hidden'); };
    btn.addEventListener('click', async () => {
      if (!signed) { say(document.querySelector('[data-show="preview"]')?.textContent || ''); return; }
      const label = btn.querySelector('span')!;
      const original = label.textContent;
      btn.disabled = true;
      label.textContent = btn.dataset.redirect || '…';
      try {
        const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...b, lang: D.lang }) });
        const out = await res.json().catch(() => ({}));
        if (res.ok && out.url) { location.href = out.url; return; }
        say(out.error === 'not_configured' || res.status === 404 ? msg.dataset.notReady! : out.error === 'price_not_set' ? msg.dataset.priceNotSet! : msg.dataset.failed!);
      } catch {
        say(msg.dataset.notReady!);
      }
      btn.disabled = false;
      label.textContent = original;
    });
    return;
  }

  /* ---------------- confirmed ---------------- */
  if (D.page === 'confirmed') {
    const labels = JSON.parse(document.querySelector<HTMLElement>('[data-status-labels]')?.dataset.statusLabels || '{}');
    const session = q.get('session_id');
    if (session) {
      showEl('checking');
      fetch(`/api/checkout-status?session_id=${encodeURIComponent(session)}`)
        .then((r) => r.json())
        .then((s) => {
          showEl('checking', false);
          if (!s.paid) { showEl('unpaid'); return; }
          showEl('paid');
          fill({ ref: s.ref, pkg: s.pkg, len: s.len, guests: s.guests, room: s.room, arrival: s.arrival, name: s.name }, {
            status: labels.paid,
            price: `${D.s.total} ${new Intl.NumberFormat(D.locale, { style: 'currency', currency: s.currency || D.currency }).format(s.amount)}`,
          });
        })
        .catch(() => { showEl('checking', false); showEl('unpaid'); });
      return;
    }
    const signed = fromQuery();
    const b = signed || fromStore();
    if (!b) { showEl('unpaid'); return; }
    if (signed && q.get('method') === 'bank') { showEl('bank'); fill(b, { status: labels.bank }); }
    else { showEl('preview'); fill(b, { status: labels.preview }); }
  }
}

document.addEventListener('astro:page-load', init);
