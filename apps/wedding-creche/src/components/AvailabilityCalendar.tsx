// A wedding-stationery availability calendar for the enquiry form. Owned by the Wedding Crèche builder.
// Visitors browse months and pick a preferred date, which fills the form's date field. Each day shows one of
// three public states: available for enquiry, unavailable, or availability unconfirmed. Choosing a date never
// reserves it. The prototype uses fictional sample data (src/data/availability.json).
// booking: the booking-app look for "Book your date" (the Lead, 9 Dec): available days are clearly tappable, booked days are
// greyed and struck through, unconfirmed days carry a small dot and can still be chosen, past days and today are greyed, and
// the chosen day is filled. A small key sits under the calendar. Meaning never rests on colour alone. The data is unchanged.
// Keyboard: arrows move by day and week, Page Up and Page Down by month, Home and End to the start and end of the
// week; Enter or Space chooses. Unavailable and past days stay focusable (so they're announced) but can't be chosen.
import { useEffect, useMemo, useRef, useState } from 'react';
import { stateFor, iso, STATE_LABELS, AVAILABILITY_IS_SAMPLE, type DayState } from '../lib/availability';

// states: false is the plain date picker for “Book your date” (8 Dec): no availability shown, only past days blocked.
// liveStates: the booking system's public states (api/availability.mjs), date -> booked | limited. Without them the sample data is used.
export type LiveStates = Record<string, 'booked' | 'limited'>;
type Props = { value: string; onSelect: (day: string) => void; idPrefix: string; states?: boolean; label?: string; booking?: boolean; liveStates?: LiveStates | null };

// The booking look's words: the key and what a screen reader hears for each day (the site's own words where it has them).
// Live holds are "Limited" (Rhys, 9 Dec); the sample data's "unconfirmed" stays "Unconfirmed", since it means not known yet.
const BOOKING_LABELS: Record<DayState, string> = { available: 'Available', unconfirmed: 'Unconfirmed', unavailable: 'Booked' };
const LIVE_LABELS: Record<DayState, string> = { available: 'Available', unconfirmed: 'Limited', unavailable: 'Booked' };
const fromLive = (live: LiveStates, day: string): DayState => (live[day] === 'booked' ? 'unavailable' : live[day] === 'limited' ? 'unconfirmed' : 'available');

const WEEKDAYS: [string, string][] = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday']];
const longDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
const monthTitle = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parse = (s: string) => new Date(`${s}T00:00:00`);

export default function AvailabilityCalendar({ value, onSelect, idPrefix, states = true, label, booking = false, liveStates = null }: Props) {
  const words = liveStates ? LIVE_LABELS : BOOKING_LABELS;
  const today = useMemo(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }, []);
  // In the booking look today can't be chosen either, so the first choosable day is tomorrow
  const firstDay = useMemo(() => (booking ? addDays(today, 1) : today), [booking, today]);
  const start = value && !Number.isNaN(parse(value).getTime()) && parse(value) >= today ? parse(value) : today;
  const [focus, setFocus] = useState<Date>(start);
  const [month, setMonth] = useState<Date>(new Date(start.getFullYear(), start.getMonth(), 1));
  const moved = useRef(false);
  const gridRef = useRef<HTMLTableElement>(null);
  const firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  // Follow the form: a date typed into the field becomes the calendar's focus.
  useEffect(() => {
    if (!value) return;
    const d = parse(value);
    if (Number.isNaN(d.getTime()) || d < today) return;
    setFocus(d); setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  }, [value, today]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${iso(focus)}"]`)?.focus();
  }, [focus]);

  const go = (d: Date) => {
    const next = d < today ? today : d;
    moved.current = true;
    setFocus(next);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  };
  const shiftMonth = (n: number) => {
    const m = new Date(month.getFullYear(), month.getMonth() + n, 1);
    if (m < firstMonth) return;
    setMonth(m);
    const day = Math.min(focus.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate());
    const f = new Date(m.getFullYear(), m.getMonth(), day);
    setFocus(f < today ? today : f);
  };

  // Monday-first weeks for the visible month.
  const weeks: (Date | null)[][] = [];
  const lead = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  let week: (Date | null)[] = Array(lead).fill(null);
  for (let n = 1; n <= days; n++) {
    week.push(new Date(month.getFullYear(), month.getMonth(), n));
    if (week.length === 7) { weeks.push(week); week = []; }
  }
  if (week.length) weeks.push([...week, ...Array(7 - week.length).fill(null)]);

  const choose = (d: Date, state: DayState) => {
    if (d < firstDay || state === 'unavailable') return;
    onSelect(iso(d));
  };

  const onKey = (e: React.KeyboardEvent, d: Date, state: DayState) => {
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(d, -1), ArrowRight: () => addDays(d, 1), ArrowUp: () => addDays(d, -7), ArrowDown: () => addDays(d, 7),
      PageUp: () => new Date(d.getFullYear(), d.getMonth() - 1, d.getDate()), PageDown: () => new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()),
      Home: () => addDays(d, -((d.getDay() + 6) % 7)), End: () => addDays(d, 6 - ((d.getDay() + 6) % 7)),
    };
    if (moves[e.key]) { e.preventDefault(); go(moves[e.key]()); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(d, state); }
  };

  const titleId = `${idPrefix}-cal-title`;
  return (
    <div className={`cal${booking ? ' cal-booking' : states ? '' : ' cal-plain'}`} role="group" aria-label={label} aria-labelledby={label ? undefined : titleId}>
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={() => shiftMonth(-1)} disabled={month <= firstMonth} aria-label="Previous month">‹</button>
        <p className="cal-title" id={titleId} aria-live="polite">{monthTitle(month)}</p>
        <button type="button" className="cal-nav" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
      </div>
      <table className="cal-grid" role="grid" aria-labelledby={titleId} ref={gridRef}>
        <thead>
          <tr>{WEEKDAYS.map(([s, l]) => <th key={s} scope="col" abbr={l}><span aria-hidden="true">{s.slice(0, 1)}</span><span className="visually-hidden">{l}</span></th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((d, j) => {
                if (!d) return <td key={j} />;
                const day = iso(d);
                const past = d < today;
                const isToday = booking && day === iso(today);
                const state: DayState = booking && liveStates ? fromLive(liveStates, day) : states || booking ? stateFor(day) : 'available';
                const chosen = value === day;
                const blocked = past || isToday || state === 'unavailable';
                const said = booking
                  ? (past ? ', in the past' : isToday ? ', today, can’t be chosen' : `, ${words[state]}`)
                  : (past ? ', in the past' : states ? `, ${STATE_LABELS[state]}` : '');
                return (
                  <td key={j} role="gridcell" aria-selected={chosen ? 'true' : undefined}>
                    <button type="button" data-day={day} className={`cal-day is-${past ? 'past' : state}${isToday ? ' is-today' : ''}${chosen ? ' is-chosen' : ''}`}
                      tabIndex={iso(focus) === day ? 0 : -1} aria-disabled={blocked ? 'true' : undefined}
                      aria-label={`${longDate(d)}${said}${chosen ? ', your chosen date' : ''}`}
                      onClick={() => { setFocus(d); choose(d, state); }} onKeyDown={(e) => onKey(e, d, state)}>
                      {d.getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {booking && <>
      <ul className="cal-key cal-key-booking" aria-label="Key">
        {(['available', 'unconfirmed', 'unavailable'] as DayState[]).map((k) => <li key={k}><span className={`cal-key-day is-${k}`} aria-hidden="true">14</span>{words[k]}</li>)}
      </ul>
      {AVAILABILITY_IS_SAMPLE && !liveStates && <p className="cal-note"><strong>Demonstration dates only: not real availability or bookings.</strong></p>}
      </>}
      {states && !booking && <>
      <ul className="cal-key" aria-label="Key">
        <li><span className="cal-swatch is-available" aria-hidden="true"></span>{STATE_LABELS.available}</li>
        <li><span className="cal-swatch is-unconfirmed" aria-hidden="true"></span>{STATE_LABELS.unconfirmed}</li>
        <li><span className="cal-swatch is-unavailable" aria-hidden="true"></span>{STATE_LABELS.unavailable}</li>
      </ul>
      <p className="cal-note">Choosing a date doesn’t reserve it.{AVAILABILITY_IS_SAMPLE && <> <strong>Demonstration dates only: not real availability or bookings.</strong></>}</p>
      </>}
    </div>
  );
}
