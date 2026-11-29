// Wedding Crèche RSVP enquiry form. SIMULATED routing only: nothing is sent, stored or followed up.
// Owned by the Wedding Crèche builder (markup and styling). Routing and core validation come from @grow/enquiry.
// Without JavaScript the form posts to /enquiry-simulated, which says nothing was sent.
// Only name and email are required, so couples can enquire before their date, venue or numbers are settled.
// No medical, additional support or safeguarding fields. Analytics events never carry what was typed.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string }> };
type BookingTerms = { text: string; status: string; flagged: boolean };
type Props = { table: Table; variant?: 'compact' | 'invitation' | 'full'; bookingTerms: BookingTerms };
const FLAG_LABELS: Record<string, string> = {
  unverified: 'Unverified', proposed: 'Proposed, awaiting approval', conflict: 'Conflicting sources, needs a decision',
  held_back: 'Held back until confirmed', missing: 'Missing, to be supplied',
};
type Errors = Record<string, string>;

const FIELD_ORDER = ['name', 'email', 'date', 'message'];
const MOMENTS: [string, string][] = [['ceremony', 'Ceremony'], ['reception', 'Drinks reception'], ['breakfast', 'Wedding breakfast'], ['speeches', 'Speeches'], ['evening', 'Evening'], ['unsure', 'Not sure yet']];
const AGE_BANDS: [string, string][] = [['under-1', 'Under 1'], ['1-2', '1 to 2'], ['3-5', '3 to 5'], ['6-8', '6 to 8'], ['9-12', '9 to 12'], ['unsure', 'Not sure yet']];
const COUNTS: [string, string][] = [['', 'Choose a rough number'], ['1-5', '1 to 5'], ['6-10', '6 to 10'], ['11-20', '11 to 20'], ['21-30', '21 to 30'], ['30+', 'More than 30'], ['unsure', 'Not sure yet']];

function shouldFail() {
  // Prototype only: ?simulate=failure, or the prototype checkbox, makes the next send fail so the failure state can be reviewed.
  if (typeof window === 'undefined') return false;
  const box = document.querySelector<HTMLInputElement>('[data-simulate-failure]');
  return /[?&]simulate=failure\b/.test(window.location.search) || Boolean(box?.checked);
}

export default function EnquiryForm({ table, variant = 'full', bookingTerms }: Props) {
  const id = useId();
  const full = variant === 'full';
  // The invitation card asks for the essentials: the day, rough numbers and ages, and how to reply.
  const guests = full || variant === 'invitation';
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const sendErrorRef = useRef<HTMLDivElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [errors, setErrors] = useState<Errors>({});
  const [summary, setSummary] = useState(false);
  const [dateUnknown, setDateUnknown] = useState(false);
  const [venueUnknown, setVenueUnknown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [thanks, setThanks] = useState<{ first: string; ack: string } | null>(null);

  useEffect(() => { formRef.current?.setAttribute('data-hydrated', 'true'); }, []);
  // Bring a message into view below the sticky header, then focus it so screen readers announce it.
  const reveal = (el: HTMLElement | null) => {
    if (!el) return;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120) });
    el.focus({ preventScroll: true });
  };
  useEffect(() => { if (summary) reveal(summaryRef.current); }, [summary]);
  useEffect(() => { if (sendFailed) reveal(sendErrorRef.current); }, [sendFailed]);
  useEffect(() => {
    if (!thanks) return;
    document.title = 'Thank you | Wedding Crèche Scotland';
    document.querySelectorAll('[data-hide-on-sent]').forEach((el) => el.setAttribute('hidden', ''));
    const el = thanksRef.current;
    if (el) {
      window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 130) });
      el.focus({ preventScroll: true });
    }
  }, [thanks]);

  function onFirstInput() {
    if (!started.current) { started.current = true; track('enquiry_started', { site: table.site, form: variant }); }
  }

  function extraChecks(data: Record<string, string>): Errors {
    const out: Errors = {};
    if (data.date && !dateUnknown) {
      const d = new Date(`${data.date}T00:00:00`);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (Number.isNaN(d.getTime())) out.date = 'Please enter the date as day, month and year.';
      else if (d < today) out.date = 'That date has already passed. Please check the year.';
    }
    return out;
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSendFailed(false);
    const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const extra = extraChecks(data);
    const res = simulateEnquiry(table, data);
    const errs: Errors = { ...(res.ok ? {} : res.errors ?? {}), ...extra };
    if (Object.keys(errs).length) {
      setErrors(errs);
      setSummary(false);
      requestAnimationFrame(() => setSummary(true));
      track('enquiry_failed', { site: table.site, reason: 'validation' });
      return;
    }
    setErrors({});
    setSummary(false);
    if (!res.routed) { // honeypot: bots see the same thanks, nothing is counted
      setThanks({ first: '', ack: 'Simulation only. Nothing has been sent.' });
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (shouldFail()) {
        setSendFailed(true);
        track('enquiry_failed', { site: table.site, reason: 'send' });
        return;
      }
      setThanks({ first: String(data.name ?? '').trim().split(/\s+/)[0] ?? '', ack: res.acknowledgement ?? '' });
      track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true' }); // only after (simulated) success
    }, 700);
  }

  function recheck(name: string) {
    if (!errors[name]) return;
    const form = formRef.current;
    if (!form) return;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const res = simulateEnquiry(table, { ...data, [HONEYPOT_FIELD]: '' });
    const now: Errors = { ...(res.ok ? {} : res.errors ?? {}), ...extraChecks(data) };
    setErrors((prev) => { const next = { ...prev }; if (now[name]) next[name] = now[name]; else delete next[name]; return next; });
  }

  const fid = (n: string) => `${id}-${n}`;
  const err = (name: string) => (errors[name] ? <p className="field-error" id={`${fid(name)}-error`} data-error-for={name}>{errors[name]}</p> : null);
  const describedBy = (name: string, hint?: string) => [hint, errors[name] ? `${fid(name)}-error` : null].filter(Boolean).join(' ') || undefined;
  const ordered = FIELD_ORDER.filter((k) => errors[k]).concat(Object.keys(errors).filter((k) => !FIELD_ORDER.includes(k)));

  return (
    <div className="rsvp-wrap">
      <form ref={formRef} className="rsvp-form" method="post" action="/enquiry-simulated" noValidate onSubmit={onSubmit}
        onInput={onFirstInput} data-simulated-enquiry="">
        <div className="form-body" hidden={Boolean(thanks)}>

        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef} hidden={!summary || ordered.length === 0}>
          <h2>Please check the details below</h2>
          <ul>
            {ordered.map((k) => (
              <li key={k}><a href={`#${fid(k)}`} onClick={(ev) => { ev.preventDefault(); const t = document.getElementById(fid(k)); t?.scrollIntoView({ block: 'nearest' }); t?.focus({ preventScroll: true }); }}>{errors[k]}</a></li>
            ))}
          </ul>
        </div>

        <p className="hint form-sim-note" id={fid('sim')}>This form is a simulation. Nothing you type is sent or saved.</p>

        <fieldset>
          <legend>The day</legend>
          <div className="field">
            <label htmlFor={fid('date')}>Date of your wedding or event <span className="optional">(optional)</span></label>
            <input className="input" type="date" id={fid('date')} name="date" disabled={dateUnknown}
              aria-invalid={errors.date ? true : undefined} aria-describedby={describedBy('date')} onChange={() => recheck('date')} />
            <label className="check check-inline"><input type="checkbox" name="date_unknown" checked={dateUnknown}
              onChange={(e) => { setDateUnknown(e.currentTarget.checked); setErrors((p) => { const n = { ...p }; delete n.date; return n; }); }} /> We haven't fixed a date yet</label>
            {err('date')}
            {full && dateUnknown && (
              <div className="field reveal">
                <label htmlFor={fid('date_rough')}>Roughly when? <span className="optional">(optional)</span></label>
                <input className="input" type="text" id={fid('date_rough')} name="date_rough" placeholder="For example, summer 2027" />
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor={fid('venue')}>Venue <span className="optional">(optional)</span></label>
            <span className="hint" id={fid('venue-hint')}>Just the name and town is fine.</span>
            <input className="input" type="text" id={fid('venue')} name="venue" autoComplete="off" disabled={venueUnknown} aria-describedby={fid('venue-hint')} />
            <label className="check check-inline"><input type="checkbox" name="venue_unknown" checked={venueUnknown} onChange={(e) => setVenueUnknown(e.currentTarget.checked)} /> We haven't chosen a venue yet</label>
          </div>
          {full && (
            <fieldset className="field">
              <legend className="field-label sub-legend">Which parts of the day? <span className="optional">(optional)</span></legend>
              <div className="check-grid three">
                {MOMENTS.map(([v, l]) => <label className="check" key={v}><input type="checkbox" name="moments" value={v} /> {l}</label>)}
              </div>
            </fieldset>
          )}
        </fieldset>

        {guests && (
          <fieldset>
            <legend>The little guests</legend>
            <div className="field">
              <label htmlFor={fid('count')}>Roughly how many? <span className="optional">(optional)</span></label>
              <select className="input" id={fid('count')} name="guest_count">
                {COUNTS.map(([v, l]) => <option key={v || 'none'} value={v}>{l}</option>)}
              </select>
            </div>
            <fieldset className="field" data-verify="Age bands, and the youngest and oldest ages accepted">
              <legend className="field-label sub-legend">Roughly what ages? <span className="optional">(optional)</span></legend>
              <span className="hint">Tick any that apply. No names or other details about the children, please.</span>
              <div className="check-grid three">
                {AGE_BANDS.map(([v, l]) => <label className="check" key={v}><input type="checkbox" name="bands" value={v} /> {l}</label>)}
              </div>
            </fieldset>
          </fieldset>
        )}

        <fieldset>
          <legend>Your details</legend>
          <div className="field">
            <label htmlFor={fid('name')}>Your name</label>
            <input className="input" id={fid('name')} name="name" autoComplete="name" aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('name')} onChange={() => recheck('name')} />
            {err('name')}
          </div>
          <div className="field">
            <label htmlFor={fid('email')}>Email address</label>
            <input className="input" id={fid('email')} name="email" type="email" autoComplete="email" spellCheck={false}
              aria-invalid={errors.email ? true : undefined} aria-describedby={describedBy('email')} onChange={() => recheck('email')} />
            {err('email')}
          </div>
          {full && (
            <div className="field">
              <label htmlFor={fid('tel')}>Phone number <span className="optional">(optional)</span></label>
              <span className="hint" id={fid('tel-hint')}>Only if you'd like a call.</span>
              <input className="input" id={fid('tel')} name="phone" type="tel" autoComplete="tel" aria-describedby={fid('tel-hint')} />
            </div>
          )}
        </fieldset>

        {full && (
          <fieldset>
            <legend>Anything else</legend>
            <div className="field">
              <label htmlFor={fid('message')}>Anything else we should know? <span className="optional">(optional)</span></label>
              <span className="hint" id={fid('msg-hint')}>Please don't include medical, support or safeguarding details here. We'll talk about those with you directly.</span>
              <textarea className="input" id={fid('message')} name="message" rows={4} aria-invalid={errors.message ? true : undefined}
                aria-describedby={describedBy('message', fid('msg-hint'))} onChange={() => recheck('message')} />
              {err('message')}
            </div>
          </fieldset>
        )}

        <div className="honey" aria-hidden="true">
          <label htmlFor={fid('hp')}>Leave this empty</label>
          <input id={fid('hp')} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </div>

        <div className="form-foot">
          <div className="send-error" role="alert" tabIndex={-1} ref={sendErrorRef} hidden={!sendFailed}>
            <h2>Sorry, that didn't send</h2>
            <p>Nothing you've typed has been lost. Please try again in a moment. If it still won't send, use the contact details at the bottom of the page.</p>
          </div>
          <button className="btn" type="submit" aria-busy={busy ? 'true' : 'false'} disabled={busy}>{busy ? 'Sending…' : variant === 'invitation' ? 'Send your reply' : 'Send your enquiry'}</button>
          <p>Sending this doesn't reserve your date or confirm a booking. We'll only use your details to reply and plan with you. <a href="/privacy">Privacy notice</a>.</p>
        </div>
        </div>

        <div className="thanks" role="status" aria-live="polite" tabIndex={-1} ref={thanksRef} data-enquiry-result="">
        {thanks && (
          <>
            <h2>Thank you{thanks.first ? `, ${thanks.first}` : ''}</h2>
            <p>Your reply has arrived. We're looking forward to hearing more about your day.</p>
            <p className="ack">{thanks.ack}</p>
            <p className="thanks-small"><span className="fact" data-fact="wedding_creche.booking_terms" data-fact-status={bookingTerms.status}>{bookingTerms.text}{bookingTerms.flagged && <span className="fact-flag"> ({FLAG_LABELS[bookingTerms.status]})</span>}</span></p>
            <p className="thanks-actions"><a className="btn btn-quiet" href="/our-childcare">Read about our childcare</a> <a className="text-link" href="/">Back to the home page</a></p>
          </>
        )}
        </div>
      </form>
    </div>
  );
}
