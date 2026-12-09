// Lesley's bookings page (/admin). Not linked anywhere, noindex. It talks only to /api/admin (api/admin.mjs), which does every check:
// the password, the session, the CSRF token and the sign-in limit. Nothing private is kept in the browser beyond the page itself:
// the session is an HttpOnly cookie this script can't read, and the CSRF token lives in memory only.
// What Lesley can do: accept or reject the provisional requests (a date held by an enquiry), close enquiries that have no date,
// and tap any day in her diary to mark it booked or available again.
import { useCallback, useEffect, useMemo, useState } from 'react';

type Details = Partial<Record<'name' | 'email' | 'phone' | 'organisation' | 'enquirer' | 'date' | 'roughDate' | 'venue' | 'children' | 'ages' | 'moments' | 'services' | 'message', string>>;
type Request = { id: string; status: 'provisional' | 'nodate'; date: string; created: number; dateBooked: boolean; past: boolean; details: Details };
type Phase = 'loading' | 'not_set_up' | 'signed_out' | 'signed_in' | 'error';

const longDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
const monthTitle = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ROWS: [keyof Details, string][] = [['enquirer', 'Who'], ['email', 'Email'], ['phone', 'Phone'], ['organisation', 'Organisation'], ['venue', 'Venue'], ['roughDate', 'Rough date'], ['children', 'Children'], ['ages', 'Ages'], ['moments', 'Parts of the day'], ['services', 'Services'], ['message', 'Message']];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

async function call(action: string, csrf = '', body?: unknown) {
  const res = await fetch(`/api/admin?action=${action}`, body === undefined
    ? { credentials: 'same-origin', headers: { Accept: 'application/json' } }
    : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(body) });
  let json: Record<string, unknown> = {};
  try { json = await res.json(); } catch { /* not JSON: treated as an error below */ }
  return { status: res.status, ...json } as { status: number; ok?: boolean; reason?: string; [k: string]: unknown };
}

export default function AdminBookings() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [csrf, setCsrf] = useState('');
  const [requests, setRequests] = useState<Request[]>([]);
  const [dates, setDates] = useState<Record<string, 'booked' | 'limited'>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');

  const refresh = useCallback(async () => {
    const [r, c] = await Promise.all([call('requests'), call('calendar')]);
    if (r.status === 401 || c.status === 401) { setPhase('signed_out'); return; }
    if (!r.ok || !c.ok) { setMessage('The bookings couldn’t be loaded just now. Please try again in a minute.'); return; }
    setRequests((r.requests as Request[]) ?? []);
    setDates((c.dates as Record<string, 'booked' | 'limited'>) ?? {});
  }, []);

  useEffect(() => {
    call('session').then((s) => {
      if (s.setup === false) { setPhase('not_set_up'); return; }
      if (s.signedIn) { setCsrf(String(s.csrf ?? '')); setPhase('signed_in'); return; }
      setPhase(s.status === 200 ? 'signed_out' : 'error');
    }).catch(() => setPhase('error'));
  }, []);
  useEffect(() => { if (phase === 'signed_in') void refresh(); }, [phase, refresh]);

  // Anything that says the session has gone (expired after 12 hours, or signed out elsewhere) goes back to the sign-in
  const act = async (action: string, body: unknown, done: (r: Awaited<ReturnType<typeof call>>) => string) => {
    setBusy(action + JSON.stringify(body));
    const r = await call(action, csrf, body).catch(() => ({ status: 0 } as Awaited<ReturnType<typeof call>>));
    setBusy('');
    if (r.status === 401) { setPhase('signed_out'); setMessage('You were signed out. Please sign in again.'); return; }
    setMessage(r.ok ? done(r) : r.reason === 'conflict' ? 'That request has already been decided.' : 'That didn’t work. Please try again.');
    await refresh();
  };

  if (phase === 'loading') return <p className="admin-status" role="status">Loading…</p>;
  if (phase === 'not_set_up') return (
    <div className="one-card admin-card" data-admin-state="not-set-up">
      <h2>Not set up yet</h2>
      <p>The booking system isn’t switched on for this website yet. Once it is, you’ll sign in here to accept or reject date requests and to keep your diary up to date.</p>
    </div>
  );
  if (phase === 'error') return <p className="admin-status" role="alert">This page couldn’t reach the bookings just now. Please try again in a minute.</p>;
  if (phase === 'signed_out') return <SignIn onSignedIn={(token) => { setCsrf(token); setMessage(''); setPhase('signed_in'); }} note={message} />;

  const open = requests.filter((r) => r.status === 'provisional');
  const undated = requests.filter((r) => r.status === 'nodate');
  return (
    <div className="admin" data-admin-state="signed-in">
      <p className="admin-bar"><button type="button" className="btn btn-quiet" onClick={async () => { await call('logout', csrf, {}); setCsrf(''); setRequests([]); setPhase('signed_out'); }}>Sign out</button></p>
      <p className="admin-message" role="status" aria-live="polite">{message}</p>

      <section aria-labelledby="admin-requests">
        <h2 id="admin-requests">Date requests</h2>
        {open.length === 0 ? <p>There are no date requests waiting for you.</p> : (
          <ul className="admin-list">
            {open.map((r) => (
              <li key={r.id} className="one-card admin-request" data-request={r.id}>
                <h3>{longDate(r.date)}</h3>
                <p className="admin-who">{r.details.name || 'No name given'}</p>
                {r.dateBooked && <p className="admin-flag"><strong>This date is already booked.</strong> Rejecting this request lets them know to look at another date.</p>}
                {r.past && <p className="admin-flag">This date has passed.</p>}
                <Details d={r.details} />
                <p className="admin-actions">
                  <button type="button" className="btn" disabled={Boolean(busy) || r.dateBooked} onClick={() => act('decide', { id: r.id, decision: 'accept' }, () => `Accepted. ${longDate(r.date)} is now booked.`)}>Accept</button>
                  <button type="button" className="btn btn-quiet" disabled={Boolean(busy)} onClick={() => act('decide', { id: r.id, decision: 'reject' }, () => `Rejected. The hold on ${longDate(r.date)} has been taken off.`)}>Reject</button>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {undated.length > 0 && (
        <section aria-labelledby="admin-undated">
          <h2 id="admin-undated">Enquiries without a date</h2>
          <ul className="admin-list">
            {undated.map((r) => (
              <li key={r.id} className="one-card admin-request" data-request={r.id}>
                <h3>{r.details.name || 'No name given'}</h3>
                <Details d={r.details} />
                <p className="admin-actions"><button type="button" className="btn btn-quiet" disabled={Boolean(busy)} onClick={() => act('decide', { id: r.id, decision: 'reject' }, () => 'Done. That enquiry has been closed.')}>Mark as dealt with</button></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="admin-diary">
        <h2 id="admin-diary">Your diary</h2>
        <p>Tap a day to mark it booked. Tap a booked day to make it available again.</p>
        <Diary dates={dates} disabled={Boolean(busy)} onToggle={(day, booked) => act('mark', { date: day, state: booked ? 'available' : 'booked' }, () => `${longDate(day)} is now ${booked ? 'available' : 'booked'}.`)} />
      </section>
    </div>
  );
}

function Details({ d }: { d: Details }) {
  const rows = ROWS.filter(([k]) => d[k]);
  if (!rows.length) return null;
  return (
    <dl className="admin-details">
      {rows.map(([k, label]) => (
        <div key={k}><dt>{label}</dt><dd>{k === 'email' ? <a href={`mailto:${d[k]}`}>{d[k]}</a> : k === 'phone' ? <a href={`tel:${String(d[k]).replace(/[^\d+]/g, '')}`}>{d[k]}</a> : d[k]}</dd></div>
      ))}
    </dl>
  );
}

function SignIn({ onSignedIn, note }: { onSignedIn: (csrf: string) => void; note: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form className="one-card admin-card admin-signin" data-admin-state="signed-out" onSubmit={async (e) => {
      e.preventDefault();
      const password = String(new FormData(e.currentTarget).get('password') ?? '');
      if (!password) { setError('Please enter the password.'); return; }
      setBusy(true);
      const r = await call('login', '', { password }).catch(() => ({ status: 0 } as Awaited<ReturnType<typeof call>>));
      setBusy(false);
      if (r.ok) { onSignedIn(String(r.csrf ?? '')); return; }
      setError(r.reason === 'slow_down' ? 'Too many tries. Please wait 15 minutes, then try again.' : r.reason === 'wrong' ? 'That password isn’t right. Please try again.' : 'Signing in didn’t work just now. Please try again in a minute.');
    }}>
      <h2>Sign in</h2>
      {note && <p>{note}</p>}
      <label htmlFor="admin-password">Password</label>
      <input className="input" id="admin-password" name="password" type="password" autoComplete="current-password" required aria-invalid={error ? true : undefined} aria-describedby={error ? 'admin-error' : undefined} />
      <p className="admin-error" id="admin-error" role="alert">{error}</p>
      <button type="submit" className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

function Diary({ dates, onToggle, disabled }: { dates: Record<string, 'booked' | 'limited'>; onToggle: (day: string, booked: boolean) => void; disabled: boolean }) {
  const today = useMemo(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }, []);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const lead = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return (
    <div className="cal cal-booking admin-diary" data-admin-diary="">
      <div className="cal-head">
        <button type="button" className="cal-nav" aria-label="Previous month" disabled={month <= first} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
        <p className="cal-title" aria-live="polite">{monthTitle(month)}</p>
        <button type="button" className="cal-nav" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
      </div>
      <table className="cal-grid">
        <thead><tr>{WEEKDAYS.map((w) => <th key={w} scope="col" abbr={w}><span aria-hidden="true">{w.slice(0, 1)}</span><span className="visually-hidden">{w}</span></th>)}</tr></thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>{w.map((d, j) => {
              if (!d) return <td key={j} />;
              const day = iso(d);
              const past = d < today;
              const st = dates[day];
              const booked = st === 'booked';
              const look = past ? 'past' : booked ? 'unavailable' : st === 'limited' ? 'unconfirmed' : 'available';
              return (
                <td key={j}>
                  <button type="button" className={`cal-day is-${look}`} data-day={day} aria-pressed={past ? undefined : booked}
                    aria-disabled={past || disabled ? 'true' : undefined}
                    aria-label={`${longDate(day)}${past ? ', in the past' : booked ? ', booked' : st === 'limited' ? ', limited: a request is waiting' : ', available'}`}
                    onClick={() => { if (!past && !disabled) onToggle(day, booked); }}>{d.getDate()}</button>
                </td>
              );
            })}</tr>
          ))}
        </tbody>
      </table>
      <ul className="cal-key cal-key-booking" aria-label="Key">
        <li><span className="cal-key-day is-available" aria-hidden="true">14</span>Available</li>
        <li><span className="cal-key-day is-unconfirmed" aria-hidden="true">14</span>Limited</li>
        <li><span className="cal-key-day is-unavailable" aria-hidden="true">14</span>Booked</li>
      </ul>
    </div>
  );
}
