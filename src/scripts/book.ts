/**
 * Booking journey (/book): a four-step form.
 *  1. Dates: package (with its own short description), length of stay, then any free arrival
 *     day on the calendar; the whole stay is marked. Guests (stepper) and accommodation.
 *  2. Your details  3. Screening  4. Review → Book now: sent to Netlify Forms ("booking"),
 *     then on to the payment page.
 * Each step lists anything missing in an alert and will not continue until it is complete.
 * Only a non-sensitive summary (no screening answers) is kept in this browser, for the payment
 * and confirmation pages; screening answers are never stored locally.
 */
import { navigate } from 'astro:transitions/client';

type I18n = {
  missing: string; sending: string; error: string; edit: string; locale: string; base: string;
  summary: Record<string, string>; screeningDone: string; consentDone: string;
  private: string; shared: string; pkgTitles: Record<string, string>;
  lens: Record<string, [string, string]>; none: string; clash: string; arrive: string; depart: string;
  prevM: string; nextM: string; wd: string[]; dateLabel: string;
};
type Len = { days: number; nights: number; label: string };
type Cal = { leadDays: number; monthsAhead: number; closed: { from: string; to: string }[] };

const STORE = 'sv-booking';
const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (s: string) => new Date(s + 'T00:00:00Z');
const addDays = (s: string, n: number) => iso(new Date(utc(s).getTime() + n * DAY));

function init() {
  const form = document.querySelector<HTMLFormElement>('form[data-booking]');
  if (!form) return;
  const t: I18n = JSON.parse(form.dataset.i18n!);
  const lengths: Record<string, Len> = JSON.parse(form.dataset.lengths!);
  const cal: Cal = JSON.parse(form.dataset.cal!);
  const rooms: { count: number; perRoom: number } = JSON.parse(form.dataset.rooms!);
  const $ = <T extends Element = HTMLElement>(s: string) => form.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...form.querySelectorAll<T>(s)];

  const steps = $$<HTMLFieldSetElement>('[data-bk-step]');
  const labels = $$('[data-bk-step-label]');
  const prev = $<HTMLButtonElement>('[data-bk-prev]');
  const next = $<HTMLButtonElement>('[data-bk-next]');
  const submit = $<HTMLButtonElement>('[data-bk-submit]');
  const alertBox = $('[data-bk-alert]');
  const pkgSel = $<HTMLSelectElement>('[data-bk-pkg]');
  const guestsIn = $<HTMLInputElement>('[data-bk-guests]');
  const arrivalIn = $<HTMLInputElement>('[data-bk-arrival]');
  const departureIn = $<HTMLInputElement>('[data-bk-departure]');
  const blurb = $('[data-bk-blurb]');
  const blurbs: Record<string, string> = JSON.parse(blurb.dataset.blurbs!);
  const fmtLong = (s: string) => utc(s).toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  let step = 0;

  /* ---------- step 1: package, length, calendar ---------- */
  const params = new URLSearchParams(location.search);
  if (params.get('package') && [...pkgSel.options].some((o) => o.value === params.get('package'))) pkgSel.value = params.get('package')!;
  const setBlurb = () => {
    blurb.classList.remove('is-in'); void blurb.offsetWidth;
    blurb.textContent = blurbs[pkgSel.value] || '';
    blurb.classList.add('is-in');
  };
  pkgSel.addEventListener('change', setBlurb);
  setBlurb();

  const lenRadios = $$<HTMLInputElement>('[data-bk-len]');
  const lenParam = params.get('length');
  if (lenParam) lenRadios.forEach((r) => (r.checked = r.value === lenParam));
  const lenId = () => lenRadios.find((r) => r.checked)?.value || '';

  const today = iso(new Date());
  const first = addDays(today, cal.leadDays);
  const lastD = new Date(utc(today)); lastD.setUTCMonth(lastD.getUTCMonth() + cal.monthsAhead);
  const last = iso(lastD);
  const closed = (d: string) => d < first || d > last || cal.closed.some((c) => d >= c.from && d <= c.to);
  const canStart = (d: string, days: number) => { for (let k = 0; k < days; k++) if (closed(addDays(d, k))) return false; return true; };

  const calBox = $('[data-bk-cal]');
  const monthsBox = $('[data-bk-cal-months]');
  const sum = $('[data-bk-cal-sum]');
  const clashMsg = $('[data-bk-cal-clash]');
  const firstD = utc(first);
  let view = new Date(Date.UTC(firstD.getUTCFullYear(), firstD.getUTCMonth(), 1));
  let start = '';
  let hover = '';
  const monthsShown = () => (matchMedia('(min-width: 900px)').matches ? 2 : 1);

  const render = () => {
    const days = lengths[lenId()]?.days || 0;
    calBox.classList.toggle('is-locked', !days);
    const end = start && days ? addDays(start, days - 1) : '';
    const hEnd = hover && days && canStart(hover, days) ? addDays(hover, days - 1) : '';
    let html = '';
    for (let m = 0; m < monthsShown(); m++) {
      const mStart = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + m, 1));
      const mt = mStart.toLocaleDateString(t.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
      const title = mt.charAt(0).toUpperCase() + mt.slice(1);
      const pad = mStart.getUTCDay();
      const inMonth = new Date(Date.UTC(mStart.getUTCFullYear(), mStart.getUTCMonth() + 1, 0)).getUTCDate();
      let cells = '';
      for (let k = 0; k < pad; k++) cells += '<span class="bk-day is-pad" aria-hidden="true"></span>';
      for (let d = 1; d <= inMonth; d++) {
        const ds = iso(new Date(Date.UTC(mStart.getUTCFullYear(), mStart.getUTCMonth(), d)));
        const isClosed = closed(ds);
        const ok = !isClosed && days > 0 && canStart(ds, days);
        const cls = ['bk-day'];
        if (isClosed) cls.push(ds < first ? 'is-past' : 'is-closed');
        else if (days && !ok) cls.push('is-nostart');
        if (end && ds >= start && ds <= end) cls.push(ds === start ? 'is-start' : ds === end ? 'is-end' : 'is-stay');
        else if (hEnd && ds >= hover && ds <= hEnd) cls.push(ds === hover ? 'is-hstart' : 'is-hstay');
        if (ds === today) cls.push('is-today');
        const dow = (pad + d - 1) % 7;
        if (dow === 0) cls.push('is-sun');
        if (dow === 6) cls.push('is-sat');
        const label = fmtLong(ds);
        cells += isClosed
          ? `<span class="${cls.join(' ')}" aria-disabled="true"><b>${d}</b></span>`
          : `<button type="button" class="${cls.join(' ')}" data-day="${ds}" aria-label="${label}"${ds === start ? ' aria-pressed="true"' : ''}${!days ? ' tabindex="-1"' : ''}><b>${d}</b></button>`;
      }
      html += `<div class="bk-month"><p class="bk-month__t">${title}</p><div class="bk-week" aria-hidden="true">${t.wd.map((w) => `<span>${w}</span>`).join('')}</div><div class="bk-grid">${cells}</div></div>`;
    }
    monthsBox.innerHTML = html;
    const prevBtn = $<HTMLButtonElement>('[data-bk-cal-prev]');
    const nextBtn = $<HTMLButtonElement>('[data-bk-cal-next]');
    prevBtn.disabled = view <= new Date(Date.UTC(firstD.getUTCFullYear(), firstD.getUTCMonth(), 1));
    const lastMonth = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + monthsShown() - 1, 1));
    nextBtn.disabled = iso(lastMonth).slice(0, 7) >= last.slice(0, 7);
    // summary line
    if (start && end) {
      const L = lengths[lenId()];
      sum.innerHTML = `<span><em>${t.arrive}</em>${fmtLong(start)}</span><span class="bk-cal__arrow" aria-hidden="true">→</span><span><em>${t.depart}</em>${fmtLong(end)}</span><span class="bk-cal__len">${t.lens[lenId()][0]} · ${t.lens[lenId()][1]}</span>`;
      sum.classList.add('is-set');
    } else {
      sum.textContent = t.none;
      sum.classList.remove('is-set');
    }
    arrivalIn.value = start && end ? start : '';
    departureIn.value = start && end ? end : '';
  };

  monthsBox.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-day]');
    if (!b) return;
    const days = lengths[lenId()]?.days || 0;
    if (!days) return;
    const d = b.dataset.day!;
    if (!canStart(d, days)) { clashMsg.classList.remove('hidden'); return; }
    clashMsg.classList.add('hidden');
    start = d;
    hover = '';
    calBox.removeAttribute('aria-invalid');
    render();
    monthsBox.querySelector<HTMLElement>(`[data-day="${d}"]`)?.focus({ preventScroll: true });
  });
  monthsBox.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-day]');
    const h = b?.dataset.day || '';
    if (h !== hover) { hover = h; render(); }
  });
  monthsBox.addEventListener('pointerleave', () => { if (hover) { hover = ''; render(); } });
  $('[data-bk-cal-prev]').addEventListener('click', () => { view = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() - 1, 1)); render(); });
  $('[data-bk-cal-next]').addEventListener('click', () => { view = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + 1, 1)); render(); });
  lenRadios.forEach((r) => r.addEventListener('change', () => {
    const days = lengths[lenId()].days;
    if (start && !canStart(start, days)) { start = ''; clashMsg.classList.remove('hidden'); } else clashMsg.classList.add('hidden');
    render();
  }));
  const mq = matchMedia('(min-width: 900px)');
  mq.addEventListener('change', render);
  document.addEventListener('astro:before-swap', () => mq.removeEventListener('change', render), { once: true });
  render();

  /* ---------- guests & accommodation ---------- */
  const maxGuests = Number(guestsIn.dataset.max) || rooms.count * rooms.perRoom;
  const updateRooms = () => {
    const g = Number(guestsIn.value);
    const sharedLabel = $('[data-bk-room="shared"]');
    const sharedIn = sharedLabel.querySelector('input')!;
    const ok = g === 1;
    sharedIn.disabled = !ok;
    if (!ok) sharedIn.checked = false;
    sharedLabel.classList.toggle('is-na', !ok);
    sharedLabel.querySelector('[data-bk-room-na]')!.classList.toggle('hidden', ok);
    $$<HTMLButtonElement>('[data-bk-guests-step]').forEach((b) => (b.disabled = Number(b.dataset.bkGuestsStep) < 0 ? g <= 1 : g >= maxGuests));
  };
  $$<HTMLButtonElement>('[data-bk-guests-step]').forEach((b) => b.addEventListener('click', () => {
    guestsIn.value = String(Math.min(maxGuests, Math.max(1, Number(guestsIn.value) + Number(b.dataset.bkGuestsStep))));
    updateRooms();
  }));
  updateRooms();

  /* ---------- validation ---------- */
  const labelFor = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    if (el.type === 'radio') {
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
        const req = group.some((x) => x.required);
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
    if (n === 0 && lenId() && !arrivalIn.value) {
      calBox.setAttribute('aria-invalid', 'true');
      missing.push({ el: calBox, label: t.dateLabel });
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
    $<HTMLInputElement>('[data-bk-pkg-mirror]').value = pkgSel.selectedOptions[0].text;
    $<HTMLInputElement>('[data-bk-guests-mirror]').value = guestsIn.value;
    const room = form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked');
    $<HTMLInputElement>('[data-bk-room-mirror]').value = room ? (room.value === 'Private room' ? t.private : t.shared) : '';
    $<HTMLInputElement>('[data-bk-arrival-mirror]').value = fmtLong(arrivalIn.value);
    $<HTMLInputElement>('[data-bk-departure-mirror]').value = fmtLong(departureIn.value);
    const L = lengths[lenId()];
    $<HTMLInputElement>('[data-bk-duration]').value = `${L.label}: ${L.days} days / ${L.nights} nights`;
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
  const buildReview = () => {
    const L = lengths[lenId()];
    const room = form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked')?.value === 'Private room' ? t.private : t.shared;
    const rows: [string, string, number][] = [
      [t.summary.pkg, t.pkgTitles[pkgSel.value], 0],
      [t.summary.date, `${fmt(arrivalIn.value)} → ${fmt(departureIn.value)} · ${L.label}`, 0],
      [t.summary.guests, guestsIn.value, 0],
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
  };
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
      // Non-sensitive summary only (never the screening answers), for payment and confirmation
      try {
        localStorage.setItem(STORE, JSON.stringify({
          ref, package: pkgSel.value, length: lenId(), arrival: arrivalIn.value, departure: departureIn.value,
          guests: Number(guestsIn.value), room: form.querySelector<HTMLInputElement>('input[name="accommodation"]:checked')?.value === 'Private room' ? 'private' : 'shared',
          name: `${val('first_name')} ${val('last_name')}`.trim(), email: val('email'), at: Date.now(),
        }));
      } catch {}
      navigate(`${t.base}/book/payment?ref=${encodeURIComponent(ref)}`);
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
