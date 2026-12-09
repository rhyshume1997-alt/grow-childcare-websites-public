// "Book your date below and we will be in touch" (8 Dec). A month calendar for choosing the wedding date. It's a date request only:
// choosing a date never reserves it. Since 9 Dec (the Lead) it reads like a booking app: available, unconfirmed and booked days from
// the existing availability data (src/data/availability.json, unchanged), with a small key. Past days, today and booked days can't be chosen.
// Choosing a date fills the enquiry form's date field (the wcs:date event, and session storage in case the form hasn't loaded yet),
// then takes the visitor on to the rest of the form. The form sends it through the existing enquiry handler, unchanged.
import { useEffect, useState } from 'react';
import AvailabilityCalendar, { type LiveStates } from './AvailabilityCalendar';

// live: the booking system is on (docs/BOOKINGS.md). The calendar then asks /api/availability for date -> booked | limited, and keeps
// the bundled sample data if that fails for any reason (not set up, the store unreachable, offline).
const STATES = new Set(['booked', 'limited']);
async function fetchLive(): Promise<LiveStates | null> {
  try {
    const res = await fetch('/api/availability', { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const body = await res.json();
    if (!body?.ok || typeof body.dates !== 'object' || !body.dates) return null;
    const out: LiveStates = {};
    for (const [d, st] of Object.entries(body.dates)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && STATES.has(String(st))) out[d] = st as 'booked' | 'limited';
    return out;
  } catch {
    return null;
  }
}

const longDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');

export default function BookYourDate({ live = false }: { live?: boolean }) {
  const [date, setDate] = useState('');
  const [liveStates, setLiveStates] = useState<LiveStates | null>(null);
  useEffect(() => { if (live) void fetchLive().then(setLiveStates); }, [live]);
  return (
    <div className="book-date" data-book-date="">
      <AvailabilityCalendar value={date} idPrefix="book" booking liveStates={liveStates} label="Choose your wedding date" onSelect={(d) => {
        setDate(d);
        try { sessionStorage.setItem('wcs-date', d); } catch { /* private browsing: the event still carries it */ }
        window.dispatchEvent(new CustomEvent('wcs:date', { detail: d }));
        // On to the rest of the form: the date field in view below the sticky header, and the next question focused.
        const field = document.querySelector<HTMLInputElement>('#enquire input[name="date"]');
        const next = document.querySelector<HTMLInputElement>('#enquire input[name="venue"]');
        if (field) window.scrollTo({ top: Math.max(0, field.getBoundingClientRect().top + window.scrollY - 140) });
        next?.focus({ preventScroll: true });
      }} />
      <p className="book-date-chosen" aria-live="polite" data-book-date-chosen="">{date ? `Your date: ${longDate(date)}. It’s now in the form below.` : ''}</p>
    </div>
  );
}
