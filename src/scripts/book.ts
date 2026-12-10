/**
 * Booking journey (/book): a four-step form.
 *  1. Dates & availability: filters dates by package and length, shows status and places,
 *     works out reservation / waiting list / enquiry, and which room types are possible.
 *  2. Your details  3. Screening  4. Review → sent to Netlify Forms ("booking-enquiry").
 * Each step lists anything missing in an alert and will not continue until it is complete.
 * Only a non-sensitive summary (no screening answers) is kept in this browser, so the
 * "next steps" preview can show the booking; screening answers are never stored locally.
 */
type DateInfo = {
  id: string; arrival: string; departure: string; length: string; days: number; nights: number;
  packages: string[] | 'any'; status: 'available' | 'limited' | 'full' | 'enquiry' | 'unavailable';
  placesLeft: number; roomsFree: number; arrivalL: string; departureL: string;
};
type I18n = {
  missing: string; sending: string; error: string; stepWord: string; of: string; nights: string; edit: string; locale: string;
  types: Record<string, string>; summary: Record<string, string>; screeningDone: string; consentDone: string; otherDatesL: string;
  private: string; shared: string; pkgTitles: Record<string, string>;
};

const STORE = 'sv-booking';

function init() {
  const form = document.querySelector<HTMLFormElement>('form[data-booking]');
  if (!form) return;
  const t: I18n = JSON.parse(form.dataset.i18n!);
  const dates: DateInfo[] = JSON.parse(form.dataset.dates!);
  const rooms: { count: number; perRoom: number } = JSON.parse(form.dataset.rooms!);
  const capacity = rooms.count * rooms.perRoom;
  const $ = <T extends Element = HTMLElement>(s: string) => form.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...form.querySelectorAll<T>(s)];

  const steps = $$<HTMLFieldSetElement>('[data-bk-step]');
  const labels = $$('[data-bk-step-label]');
  const prev = $<HTMLButtonElement>('[data-bk-prev]');
  const next = $<HTMLButtonElement>('[data-bk-next]');
  const submit = $<HTMLButtonElement>('[data-bk-submit]');
  const alertBox = $('[data-bk-alert]');
  const pkgSel = $<HTMLSelectElement>('[data-bk-pkg]');
  const guestsSel = $<HTMLSelectElement>('[data-bk-guests]');
  const other = $<HTMLInputElement>('[data-bk-other]');
  const arrival = $<HTMLInputElement>('[data-bk-arrival]');
  const departure = $<HTMLInputElement>('[data-bk-departure]');
  let step = 0;

  /* ---------- step 1: dates & availability ---------- */
  const params = new URLSearchParams(location.search);
  if (params.get('package') && [...pkgSel.options].some((o) => o.value === params.get('package'))) pkgSel.value = params.get('package')!;
  const lenParam = params.get('length');
  if (lenParam) $$<HTMLInputElement>('[data-bk-len]').forEach((r) => (r.checked = r.value === lenParam));

  const selectedDate = () => {
    const r = form.querySelector<HTMLInputElement>('input[name="retreat_date"]:checked');
    return r ? dates.find((d) => d.id === r.dataset.id) || null : null;
  };
  const bookingType = (d: DateInfo | null) => (!d ? 'enquiry' : d.status === 'full' ? 'waitlist' : d.status === 'enquiry' ? 'enquiry' : 'reservation');

  const filterDates = () => {
    const pkg = pkgSel.value;
    const len = form.querySelector<HTMLInputElement>('[data-bk-len]:checked')?.value || 'all';
    let shown = 0;
    $$('[data-bk-date]').forEach((card) => {
      const okPkg = card.dataset.pkgs === 'any' || card.dataset.pkgs!.split(' ').includes(pkg);
      const okLen = len === 'all' || card.dataset.len === len;
      card.hidden = !(okPkg && okLen);
      if (card.hidden) { const r = card.querySelector('input')!; r.checked = false; } else shown++;
    });
    $('[data-bk-nodates]').classList.toggle('hidden', shown > 0);
    updateRoomOptions();
  };

  const updateRoomOptions = () => {
    const d = selectedDate();
    const type = bookingType(d);
    $$('[data-bk-note]').forEach((n) => n.classList.toggle('hidden', !d || n.dataset.bkNote !== d.status));
    // guests: a reservation can take at most the places left; waitlist/enquiry up to capacity
    const max = d && type === 'reservation' ? Math.max(1, d.placesLeft) : capacity;
    [...guestsSel.options].forEach((o) => (o.disabled = Number(o.value) > max));
    if (Number(guestsSel.value) > max) guestsSel.value = String(max);
    const g = Number(guestsSel.value);
    const strict = !!d && type === 'reservation';
    const privOk = !strict || Math.ceil(g / rooms.perRoom) <= d!.roomsFree;
    const sharedOk = g === 1 && (!strict || d!.placesLeft >= 1);
    const setRoom = (kind: string, ok: boolean) => {
      const label = $(`[data-bk-room="${kind}"]`);
      const input = label.querySelector('input')!;
      input.disabled = !ok;
      if (!ok) input.checked = false;
      label.querySelector('[data-bk-room-na]')!.classList.toggle('hidden', ok);
      label.classList.toggle('opacity-50', !ok);
    };
    setRoom('private', privOk);
    setRoom('shared', sharedOk);
  };

  pkgSel.addEventListener('change', filterDates);
  $$('[data-bk-len]').forEach((r) => r.addEventListener('change', filterDates));
  $$('input[name="retreat_date"]').forEach((r) => r.addEventListener('change', () => { other.checked = false; updateRoomOptions(); }));
  other.addEventListener('change', () => {
    if (other.checked) $$<HTMLInputElement>('input[name="retreat_date"]').forEach((r) => (r.checked = false));
    updateRoomOptions();
  });
  guestsSel.addEventListener('change', updateRoomOptions);
  filterDates();

  /* ---------- validation ---------- */
  const labelFor = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    if (el.type === 'radio') {
      if (el.name === 'retreat_date') return form.querySelector('[data-bk-dates]')!.getAttribute('aria-label') || el.name;
      const group = el.closest('[role="radiogroup"]');
      return group?.getAttribute('aria-label') || el.name;
    }
    if (el.type === 'checkbox') {
      const txt = (el.closest('label')?.querySelector('.font-medium') || el.closest('label'))?.textContent || '';
      return txt.trim().replace(/\s+/g, ' ').slice(0, 90) + (txt.length > 90 ? '…' : '');
    }
    const l = el.id ? form.querySelector(`label[for="${el.id}"]`) : null;
    return (l?.textContent || el.name).replace('*', '').trim();
  };

  const validate = (n: number) => {
    const fs = steps[n];
    const missing: { el: HTMLElement; label: string }[] = [];
    const seenRadio = new Set<string>();
    fs.querySelectorAll<HTMLElement>('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    const fields = [...fs.querySelectorAll<HTMLInputElement>('input, select, textarea')].filter((f) => !f.readOnly && f.type !== 'hidden');
    for (const f of fields) {
      if (f.type === 'radio') {
        if (seenRadio.has(f.name)) continue;
        const group = fields.filter((x) => x.type === 'radio' && x.name === f.name);
        const req = group.some((x) => x.required) || (f.name === 'retreat_date' && !other.checked);
        seenRadio.add(f.name);
        if (req && !group.some((x) => x.checked)) {
          group.forEach((x) => x.closest('label')?.setAttribute('aria-invalid', 'true'));
          missing.push({ el: group.find((x) => !x.disabled && !x.closest('[hidden]')) || group[0], label: labelFor(f) });
        }
        continue;
      }
      if (f.type === 'checkbox') {
        if (f.required && !f.checked) { f.closest('label')?.setAttribute('aria-invalid', 'true'); missing.push({ el: f, label: labelFor(f) }); }
        continue;
      }
      if (!f.checkValidity() || (f.required && !f.value.trim())) {
        f.setAttribute('aria-invalid', 'true');
        missing.push({ el: f, label: labelFor(f) });
      }
    }
    if (n === 1 && arrival.value && departure.value && departure.value <= arrival.value) {
      departure.setAttribute('aria-invalid', 'true');
      missing.push({ el: departure, label: labelFor(departure) });
    }
    if (missing.length) {
      alertBox.className = 'bk-alert mb-8';
      alertBox.innerHTML = `<span aria-hidden="true">⚠</span><div><p class="font-medium">${t.missing}</p><ul class="mt-2 list-disc pl-5">${missing
        .map((m) => `<li>${m.label.replace(/</g, '&lt;')}</li>`)
        .join('')}</ul></div>`;
      // restart the shake animation
      alertBox.style.animation = 'none'; void alertBox.offsetWidth; alertBox.style.animation = '';
      scrollToForm();
      alertBox.focus({ preventScroll: true });
      return false;
    }
    alertBox.className = 'hidden';
    return true;
  };
  form.addEventListener('input', (e) => {
    const el = e.target as HTMLElement;
    el.removeAttribute('aria-invalid');
    el.closest('label')?.removeAttribute('aria-invalid');
    if (el instanceof HTMLInputElement && el.type === 'radio') form.querySelectorAll(`input[name="${el.name}"]`).forEach((r) => r.closest('label')?.removeAttribute('aria-invalid'));
  });

  /* ---------- moving between steps ---------- */
  const scrollToForm = () => {
    const y = form.getBoundingClientRect().top + window.scrollY - 140;
    const lenis = (window as any).svLenis;
    lenis ? lenis.scrollTo(y, { duration: 1.1 }) : window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const carryOver = () => {
    const d = selectedDate();
    $<HTMLInputElement>('[data-bk-pkg-mirror]').value = pkgSel.selectedOptions[0].text;
    $<HTMLInputElement>('[data-bk-guests-mirror]').value = guestsSel.value;
    const room = form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked');
    $<HTMLInputElement>('[data-bk-room-mirror]').value = room ? (room.value === 'Private room' ? t.private : t.shared) : '';
    $<HTMLInputElement>('[data-bk-type]').value = bookingType(d);
    $<HTMLInputElement>('[data-bk-date-id]').value = d?.id || 'other dates';
    $<HTMLInputElement>('[data-bk-duration]').value = d ? `${d.days} days / ${d.nights} nights` : '';
    if (d) { arrival.value = d.arrival; departure.value = d.departure; }
    arrival.readOnly = departure.readOnly = !!d;
  };

  const show = (n: number, scroll = true) => {
    step = n;
    steps.forEach((s, k) => (s.hidden = k !== n));
    labels.forEach((l, k) => (l.dataset.state = k === n ? 'current' : k < n ? 'done' : ''));
    prev.classList.toggle('invisible', n === 0);
    next.classList.toggle('hidden', n === steps.length - 1);
    submit.classList.toggle('hidden', n !== steps.length - 1);
    alertBox.className = 'hidden';
    if (n === 3) buildReview();
    if (scroll) {
      scrollToForm();
      steps[n].querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
      steps[n].querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    }
  };
  next.addEventListener('click', () => {
    if (!validate(step)) return;
    if (step === 0) carryOver();
    show(step + 1);
  });
  prev.addEventListener('click', () => show(step - 1));

  /* ---------- review ---------- */
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value || '';
  const fmt = (iso: string) => (iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString(t.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
  function buildReview() {
    const d = selectedDate();
    const room = form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked')?.value === 'Private room' ? t.private : t.shared;
    const rows: [string, string, number][] = [
      [t.summary.pkg, t.pkgTitles[pkgSel.value], 0],
      [t.summary.date, `${fmt(arrival.value)} → ${fmt(departure.value)}${d ? ` · ${d.nights} ${t.nights}` : ` · ${t.otherDatesL}`}`, d ? 0 : 1],
      [t.summary.type, t.types[bookingType(d)], 0],
      [t.summary.guests, guestsSel.value, 0],
      [t.summary.room, room, 0],
      [t.summary.name, `${val('first_name')} ${val('last_name')}`, 1],
      [t.summary.email, val('email'), 1],
      [t.summary.phone, val('phone'), 1],
      [t.summary.country, val('country'), 1],
      [t.summary.exp, val('previous_experience') || '—', 1],
      [t.summary.message, val('message') || '—', 1],
      [t.summary.screening, t.screeningDone, 2],
      [t.summary.consent, t.consentDone, 2],
    ];
    $('[data-bk-review]').innerHTML = rows
      .map(([k, v, s]) => `<div class="review-row"><dt>${esc(k)}</dt><dd class="flex items-start justify-between gap-4"><span>${esc(v)}</span><button type="button" class="eyebrow shrink-0 text-gold-soft underline underline-offset-4" data-bk-goto="${s}">${esc(t.edit)}</button></dd></div>`)
      .join('');
  }
  form.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-bk-goto]');
    if (b) show(Number(b.dataset.bkGoto));
  });

  /* ---------- submit ---------- */
  const makeRef = () => {
    const d = new Date();
    const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rnd = crypto.getRandomValues(new Uint8Array(4));
    return `SV-${ymd}-${[...rnd].map((b) => abc[b % abc.length]).join('')}`;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let k = 0; k < steps.length - 1; k++) if (!validate(k)) { show(k, false); validate(k); return; }
    const ref = makeRef();
    $<HTMLInputElement>('[data-bk-ref]').value = ref;
    const label = submit.querySelector('span')!;
    const original = label.textContent;
    submit.disabled = true;
    label.textContent = t.sending;
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form) as any).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      const d = selectedDate();
      // Non-sensitive summary only (never the screening answers)
      try {
        localStorage.setItem(STORE, JSON.stringify({
          ref, package: pkgSel.value, length: d?.length || '', arrival: arrival.value, departure: departure.value, nights: d?.nights ?? null,
          guests: Number(guestsSel.value), room: form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked')?.value === 'Private room' ? 'private' : 'shared',
          name: `${val('first_name')} ${val('last_name')}`.trim(), type: bookingType(d), at: Date.now(),
        }));
      } catch {}
      steps.forEach((s) => (s.hidden = true));
      $('[data-bk-nav]').classList.add('hidden');
      $('[data-bk-progress]').classList.add('hidden');
      const done = $('[data-bk-done]');
      $('[data-bk-done-ref]').textContent = ref;
      done.classList.remove('hidden');
      scrollToForm();
      done.focus({ preventScroll: true });
    } catch {
      alertBox.className = 'bk-alert mb-8';
      alertBox.textContent = t.error;
      submit.disabled = false;
      label.textContent = original;
      scrollToForm();
    }
  });

  show(0, false);
}

document.addEventListener('astro:page-load', init);
