// Wedding Crèche RSVP enquiry form. SIMULATED by default: nothing is sent, stored or followed up. When the site is built with
// WEDDING_ENQUIRY_LIVE=1 (a private build setting, see docs/ENQUIRY-DELIVERY.md) the same form posts to the Resend handler in
// api/enquiry.mjs instead, which emails Lesley or the office. The checks, layout and wording around it are the same.
// Owned by the Wedding Crèche builder (markup and styling). Routing and core validation come from @grow/enquiry.
// Without JavaScript the form posts to /enquiry-simulated, which says nothing was sent.
// Still no booking and no payment: an enquiry never reserves a date, and the date and services are only what the visitor chose.
// Only name and email are required, so anyone can enquire before the date, venue or numbers are settled.
// "Who's making the enquiry?" adapts the wording for couples, guests, family, planners and venues.
// Nothing here promises a place: availability and the organiser's or venue's agreement are confirmed afterwards.
// No medical, additional support or safeguarding fields. Analytics events never carry what was typed.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';
import { CARE_OPTIONS, isCareKey, type CareKey } from '../content/offer';
import { downloadDateCard, type DateCardText } from '../lib/dateCard';
import AvailabilityCalendar from './AvailabilityCalendar';
import { stateFor, STATE_LABELS } from '../lib/availability';
import { routeFor } from '../data/recipients';
import { WHO, MOMENTS, AGE_BANDS, GUEST_COUNTS, COUNTS, MULTI_FIELDS, type Who } from '../lib/enquiryOptions';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string }> };
type BookingTerms = { text: string; status: string; flagged: boolean; note: string };
// base: the address of the review version (/plain, /designed or /mix), so the privacy, childcare and home links stay in it.
// services: the items on the service menu (id, name), never prices. live / ack: the private build settings (see the header note).
// turnstileSiteKey: the public Cloudflare Turnstile site key (WEDDING_TURNSTILE_SITE_KEY at build). Only a live form shows the check.
type Props = { table: Table; variant?: 'compact' | 'invitation' | 'full'; bookingTerms: BookingTerms; base?: string; services?: [string, string][]; live?: boolean; ack?: boolean; turnstileSiteKey?: string; availability?: boolean; bookings?: boolean; email?: boolean };
const FLAG_LABELS: Record<string, string> = {
  unverified: 'Unverified', proposed: 'Proposed, awaiting approval', conflict: 'Conflicting sources, needs a decision',
  held_back: 'Held back until confirmed', missing: 'Missing, to be supplied',
};
type Errors = Record<string, string>;

const FIELD_ORDER = ['name', 'email', 'date', 'message'];
type Copy = { message: string; date: string; dateUnknown: string; venue: string; venueUnknown: string | null; count: string; note: string | null; org: boolean; thanks: string; terms: boolean };
// Proposed wording, awaiting approval from Lesley. The notes describe a process still to be confirmed (data-verify).
const COPY: Record<Who, Copy> = {
  '': { message: "What childcare would help?", date: 'Date of the wedding or event', dateUnknown: "The date isn’t fixed yet", venue: 'Venue', venueUnknown: "The venue isn’t chosen yet", count: 'Roughly how many children?', note: null, org: false, thanks: "We’ll be in touch to talk about the celebration and the little guests.", terms: true },
  couple: { message: "What childcare would help on the day?", date: 'Date of your wedding', dateUnknown: "We haven’t fixed a date yet", venue: 'Venue', venueUnknown: "We haven’t chosen a venue yet", count: 'Roughly how many children are coming?', note: null, org: false, thanks: "We’re looking forward to hearing more about your day.", terms: true },
  guest: { message: "Whose wedding is it, and what childcare would help?", date: 'Date of the wedding', dateUnknown: "I don’t know the date yet", venue: 'Where is the wedding?', venueUnknown: "I’m not sure of the venue yet", count: 'How many of your children would need looking after?', note: "Lovely that you’re thinking ahead. Before anything can be arranged, we’ll check with whoever is organising the wedding, or with the venue, that childcare can be provided. Then we’ll agree how it would work on the day. Sending this doesn’t mean a place is available.", org: false, thanks: "We’ll be in touch. Before anything is agreed, we’ll check the arrangements with whoever is organising the wedding, or with the venue.", terms: false },
  family: { message: "What childcare would help, and who’s organising the day?", date: 'Date of the wedding', dateUnknown: "The date isn’t fixed yet", venue: 'Venue', venueUnknown: "The venue isn’t chosen yet", count: 'Roughly how many children are coming?', note: "Thanks for helping. We’ll agree the arrangements with whoever is organising the wedding, so let us know in your message if you’d like us to speak to the couple too.", org: false, thanks: "We’ll be in touch to talk it through, and we’re happy to speak to the couple too.", terms: true },
  planner: { message: "What childcare would help at the event?", date: 'Date of the event', dateUnknown: "The date isn’t fixed yet", venue: 'Venue', venueUnknown: "The venue isn’t confirmed yet", count: 'Roughly how many children are expected?', note: "Planning more than one event? Tell us about the first, and we’ll talk about the rest.", org: true, thanks: "We’ll be in touch to talk through the event and how we’d work alongside you.", terms: true },
  venue: { message: "What would you like to talk about?", date: 'Date of the event', dateUnknown: "This is a general enquiry, not for one date", venue: 'Venue name', venueUnknown: null, count: 'Roughly how many children, if you know?', note: "Let us know whether you’re asking about one celebration or about working with us more generally.", org: false, thanks: "We’ll be in touch to talk about your venue and the celebrations you host.", terms: false },
  other: { message: "What childcare would help?", date: 'Date of the event', dateUnknown: "The date isn’t fixed yet", venue: 'Venue', venueUnknown: "The venue isn’t chosen yet", count: 'Roughly how many children?', note: "Tell us a little about the celebration and how you’re involved, and we’ll take it from there.", org: false, thanks: "We’ll be in touch to talk about the celebration and the little guests.", terms: true },
};
// Live sending (only in a build made with WEDDING_ENQUIRY_LIVE=1). Draft wording, for Lesley to approve.
const LIVE_THANKS = (label: string, acknowledged: boolean) => `We have passed your enquiry to ${label}.${acknowledged ? ' We have also sent you an email to say we have it. That email is not a booking confirmation.' : ''} Nothing is booked yet.`;
const SLOW_DOWN = 'You have sent a few enquiries in a short time. Please wait a few minutes and try again, or use the contact details at the bottom of the page.';
// Cloudflare Turnstile (only in a live build with a site key). the script from Cloudflare, rendered explicitly, no package. The widget adds
// its token to the form as cf-turnstile-response; tokens are single-use and expire after five minutes, so it is reset after any failed send.
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
type Turnstile = { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void };
declare global { interface Window { turnstile?: Turnstile } }
let turnstileLoading: Promise<Turnstile> | null = null;
function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  turnstileLoading ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = TURNSTILE_SRC;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : fail(new Error('missing')));
    s.onerror = () => { turnstileLoading = null; fail(new Error('blocked')); };
    document.head.appendChild(s);
  });
  return turnstileLoading;
}
const CHECK_BLOCKED = 'The spam check couldn’t load, so this form can’t send right now. Please try again later, or use the contact details at the bottom of the page.';
const CHECK_FAILED = 'The spam check didn’t work. Please try it again, or use the contact details at the bottom of the page.';
const CHECK_FIRST = 'Please finish the spam check just above the button, then send again.';
// The booking system (docs/BOOKINGS.md): when the website can't take an enquiry, enquiries are still very welcome by other routes
const NO_CHECK = 'Enquiries can’t be sent from the website just yet. They’re very welcome by email or phone: the details are at the bottom of the page.';
const STORE_DOWN = 'We couldn’t send that just now. Enquiries are very welcome: please try again in a few minutes, or use the contact details at the bottom of the page.';

// Everything the form holds, with the tick-more-than-once answers kept as lists, so none is lost on the way to the handler.
function payloadOf(form: HTMLFormElement): Record<string, string | string[]> {
  const fd = new FormData(form);
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== 'string') continue;
    if (MULTI_FIELDS.includes(k)) out[k] = [...((out[k] as string[] | undefined) ?? []), v];
    else out[k] = v;
  }
  return out;
}

// What the calendar says about a date, for the line under the date field. Never a reservation.
function dateStatus(day: string): string {
  const d = new Date(`${day}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  const label = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
  const state = stateFor(day);
  const extra = state === 'unavailable' ? " You can still send an enquiry, and we’ll let you know if anything changes." : " This doesn’t reserve the date.";
  return `${label}: ${STATE_LABELS[state].toLowerCase()}.${extra}`;
}

// The date for the card: the date given, a rough date, or "to be decided". Never treated as reserved.
function dateLabel(data: Record<string, string>): string {
  if (data.date && !data.date_unknown) {
    const d = new Date(`${data.date}T00:00:00`);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
  }
  const rough = String(data.date_rough ?? '').trim();
  return rough ? rough.slice(0, 60) : 'Date to be decided';
}
const cardFor = (who: Who) => (['couple', 'guest', 'family'].includes(who) ? 'For your little guests' : 'For the little guests');
function cardText(t: { first: string; who: Who; date: string }): DateCardText {
  return {
    kicker: cardFor(t.who),
    date: t.date,
    body: [`Thank you${t.first ? `, ${t.first},` : ''} for telling us about the celebration.`, "We’ll be in touch to talk through the childcare you need."],
    note: ['Childcare arrangements are yet to be confirmed.', "This card isn’t a booking and doesn’t reserve the date."],
  };
}

// A small botanical sprig (the same drawing as the table plan), inline so the card works on any page.
const LEAVES: [number, number, number, number, number][] = [[22, 44, 7, 3.2, -38], [26, 53, 7, 3.2, 14], [44, 36, 7.5, 3.4, -44], [50, 45, 7.5, 3.4, 8], [66, 26, 7, 3.2, -50], [73, 35, 7, 3.2, 0], [88, 15, 6, 2.8, -56], [96, 22, 6, 2.8, -6]];
function Sprig() {
  return (
    <svg className="date-card-sprig" viewBox="0 0 120 60" aria-hidden="true" focusable="false">
      <path d="M4 52 C30 46 58 34 82 20 C94 13 105 8 116 6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <g fill="currentColor" fillOpacity=".55">{LEAVES.map(([cx, cy, rx, ry, r]) => <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${r} ${cx} ${cy})`} />)}</g>
      <circle cx="112" cy="7" r="2.6" fill="currentColor" fillOpacity=".7" />
    </svg>
  );
}

function shouldFail() {
  // Prototype only: ?simulate=failure, or the prototype checkbox, makes the next send fail so the failure state can be reviewed.
  if (typeof window === 'undefined') return false;
  const box = document.querySelector<HTMLInputElement>('[data-simulate-failure]');
  return /[?&]simulate=failure\b/.test(window.location.search) || Boolean(box?.checked);
}

// availability: false on the one design (8 Dec): the date is a request only, so no availability states or calendar key are shown.
export default function EnquiryForm({ table, variant = 'full', bookingTerms, base = '/designed', services = [], live = false, ack = false, turnstileSiteKey = '', availability = true, bookings = false, email = live && !bookings }: Props) {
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
  const [date, setDate] = useState('');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [venueUnknown, setVenueUnknown] = useState(false);
  const [who, setWho] = useState<Who>('');
  const copy = COPY[who];
  const [busy, setBusy] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [failText, setFailText] = useState('');
  // The spam check: '' (none), loading, ready (waiting for the visitor), done (has a token), failed, blocked (script didn't load).
  const useCheck = live && Boolean(turnstileSiteKey);
  const checkRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [check, setCheck] = useState<'' | 'loading' | 'ready' | 'done' | 'failed' | 'blocked'>('');
  useEffect(() => {
    if (!useCheck) return;
    let cancelled = false;
    setCheck('loading');
    loadTurnstile().then((ts) => {
      if (cancelled || !checkRef.current || widgetId.current) return;
      setCheck('ready');
      widgetId.current = ts.render(checkRef.current, {
        sitekey: turnstileSiteKey,
        theme: 'light',
        'response-field-name': 'cf-turnstile-response',
        callback: () => setCheck('done'),
        'expired-callback': () => setCheck('ready'),
        'timeout-callback': () => setCheck('ready'),
        'error-callback': () => setCheck('failed'),
      });
    }).catch(() => { if (!cancelled) setCheck('blocked'); });
    return () => { cancelled = true; };
  }, [useCheck, turnstileSiteKey]);
  const resetCheck = () => {
    if (!useCheck || !widgetId.current || !window.turnstile) return;
    window.turnstile.reset(widgetId.current);
    setCheck('ready');
  };
  const [thanks, setThanks] = useState<{ first: string; ack: string; who: Who; date: string } | null>(null);
  const [saved, setSaved] = useState<'' | 'saving' | 'saved' | 'failed'>('');
  // Which kind of care (dual offer, 13 Dec): a service page's button opens this form with ?service=, so the choice is made for them.
  // Read after hydration; without JavaScript the radios simply start unticked and the form still sends.
  const [care, setCare] = useState<CareKey | ''>('');
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('service');
    if (isCareKey(fromUrl)) { setCare(fromUrl); track('service_selected', { site: table.site, service: fromUrl, from: 'link' }); }
  }, []);
  const chooseCare = (v: CareKey) => { setCare(v); track('service_selected', { site: table.site, service: v, from: 'form' }); };
  // Parts of the day: controlled, so the Order of the Day section (or ?moments= on the enquiry page) can pre-tick them.
  const [moments, setMoments] = useState<string[]>([]);
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).getAll('moments').flatMap((v) => v.split(','));
    let fromStore: string[] = [];
    try { fromStore = JSON.parse(sessionStorage.getItem('wcs-moments') ?? '[]'); } catch { /* ignore */ }
    const valid = (list: string[]) => list.filter((v) => MOMENTS.some(([m]) => m === v));
    const first = valid(fromUrl.length ? fromUrl : fromStore);
    if (first.length) setMoments(first);
    const onPick = (e: Event) => setMoments(valid((e as CustomEvent<string[]>).detail ?? []));
    window.addEventListener('wcs:moments', onPick);
    return () => window.removeEventListener('wcs:moments', onPick);
  }, []);

  // A date chosen on the home page's “Book your date” calendar fills the date field (the event, or storage if it came before this loaded).
  useEffect(() => {
    const take = (d: string | null) => {
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      setDateUnknown(false);
      setDate(d);
      setErrors((p) => { const n = { ...p }; delete n.date; return n; });
    };
    try { take(sessionStorage.getItem('wcs-date')); } catch { /* ignore */ }
    const onDate = (e: Event) => take((e as CustomEvent<string>).detail ?? null);
    window.addEventListener('wcs:date', onDate);
    return () => window.removeEventListener('wcs:date', onDate);
  }, []);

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

  async function sendLive(form: HTMLFormElement, data: Record<string, string>, routeKey: string) {
    // Live: the success message, the card and the event only happen once the handler says the email was sent. Nothing is stored here.
    if (useCheck && check !== 'done') {
      setFailText(check === 'blocked' ? CHECK_BLOCKED : check === 'failed' ? CHECK_FAILED : CHECK_FIRST);
      setSendFailed(true);
      return;
    }
    setBusy(true);
    const reply = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadOf(form)) })
      .then((r) => r.json().then((j) => ({ status: r.status, ...j }))).catch(() => null);
    setBusy(false);
    if (reply?.ok) {
      setThanks({ first: String(data.name ?? '').trim().split(/\s+/)[0] ?? '', ack: LIVE_THANKS(String(reply.label ?? 'the team'), Boolean(reply.acknowledged)), who, date: dateLabel(data) });
      track('enquiry_submitted', { site: table.site, route: routeKey, simulated: 'false', enquirer: who || 'unanswered', service: care || 'unanswered' });
      return;
    }
    resetCheck(); // any failed send uses up the token
    if ((reply?.reason === 'invalid' || reply?.reason === 'date_booked') && reply.errors) { // date_booked: Lesley has just booked that date
      setErrors(reply.errors);
      requestAnimationFrame(() => setSummary(true));
      track('enquiry_failed', { site: table.site, reason: 'validation' });
      return;
    }
    setFailText(reply?.reason === 'slow_down' ? SLOW_DOWN : reply?.reason === 'challenge' ? CHECK_FAILED : reply?.reason === 'no_check' ? NO_CHECK : reply?.reason === 'store_down' ? STORE_DOWN : '');
    setSendFailed(true);
    track('enquiry_failed', { site: table.site, reason: reply?.reason ? String(reply.reason).slice(0, 40) : 'error' });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSendFailed(false);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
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
    if (!res.routed) { // honeypot: bots see the same thanks, nothing is counted or posted
      setThanks({ first: '', ack: live ? LIVE_THANKS('the team', false) : 'Simulation only. Nothing has been sent.', who, date: dateLabel(data) });
      return;
    }
    if (live) { void sendLive(form, data, res.routeKey ?? 'none'); return; }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (shouldFail()) {
        setSendFailed(true);
        track('enquiry_failed', { site: table.site, reason: 'send' });
        return;
      }
      setThanks({ first: String(data.name ?? '').trim().split(/\s+/)[0] ?? '', ack: res.acknowledgement ?? '', who, date: dateLabel(data) });
      track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true', enquirer: who || 'unanswered', service: care || 'unanswered' }); // only after (simulated) success; a category, never what was typed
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
        onInput={onFirstInput} data-simulated-enquiry={live ? undefined : ''} data-live-enquiry={live ? '' : undefined}>
        <div className="form-body" hidden={Boolean(thanks)}>

        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef} hidden={!summary || ordered.length === 0}>
          <h2>Please check the details below</h2>
          <ul>
            {ordered.map((k) => (
              <li key={k}><a href={`#${fid(k)}`} onClick={(ev) => { ev.preventDefault(); const t = document.getElementById(fid(k)); t?.scrollIntoView({ block: 'nearest' }); t?.focus({ preventScroll: true }); }}>{errors[k]}</a></li>
            ))}
          </ul>
        </div>

        {live && bookings
          ? <p className="hint form-sim-note" id={fid('sim')} data-verify="Draft wording for your approval.">We keep your enquiry privately for Lesley{email ? ' and email it to her' : ''}. If you’ve chosen a date, we hold it for you while she looks at it. Nothing is booked until she confirms it.</p>
          : live
          ? <p className="hint form-sim-note" id={fid('sim')} data-verify="Draft wording for your approval.">We email your enquiry to Lesley, or to the Grow Childcare office for general questions{ack ? ', and send you one email to say we have it' : ''}. We don’t store it on this website.</p>
          : <p className="hint form-sim-note" id={fid('sim')}>This form is a simulation. Nothing you type is sent or saved.</p>}
        <p className="form-required-note">Only your name and email are needed. Everything else is optional, so answer what you can.</p>

        <fieldset className="who" aria-describedby={fid('who-hint')}>
          <legend>Who’s making the enquiry?</legend>
          <span className="hint" id={fid('who-hint')}>So we can ask the right questions.</span>
          <div className="who-options">
            {WHO.map(([v, l]) => (
              <label className="check who-option" key={v}>
                <input type="radio" name="enquirer" value={v} checked={who === v} onChange={() => setWho(v)} /> {l}
              </label>
            ))}
          </div>
          <p className="who-note" aria-live="polite" data-verify={copy.note ? 'Please confirm how enquiries from guests, family, planners and venues are handled, and whose agreement you need.' : undefined}>{copy.note ?? ''}</p>
        </fieldset>

        {full && (
          <fieldset className="who" data-care-choice>
            <legend>Which kind of care?</legend>
            <span className="hint">Proposed: three ways we can help. Not sure? Choose the last one.</span>
            <div className="who-options">
              {CARE_OPTIONS.map(([v, l]) => (
                <label className="check who-option" key={v}>
                  <input type="radio" name="care" value={v} checked={care === v} onChange={() => chooseCare(v)} /> {l}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>The day</legend>
          <div className="field">
            <label htmlFor={fid('date')}>{copy.date}</label>
            <span className="hint" id={fid('date-hint')}>Day, month and year, for example 12/06/2027.</span>
            <input className="input" type="date" id={fid('date')} name="date" disabled={dateUnknown} value={date}
              aria-invalid={errors.date ? true : undefined} aria-describedby={describedBy('date', `${fid('date-hint')} ${fid('date-status')}`)}
              onChange={(e) => { setDate(e.currentTarget.value); recheck('date'); }} />
            <p className="date-status hint" id={fid('date-status')} aria-live="polite">{date && !dateUnknown ? (availability ? dateStatus(date) : 'This is a request only and doesn’t reserve the date. We’ll be in touch to confirm.') : ''}</p>
            {availability && <><button type="button" className="cal-toggle" aria-expanded={calendarOpen} aria-controls={fid('cal')} disabled={dateUnknown}
              onClick={() => setCalendarOpen((o) => !o)}>{calendarOpen ? 'Hide the calendar' : 'Check availability on the calendar'}</button>
            <div id={fid('cal')} hidden={!calendarOpen || dateUnknown}>
              {calendarOpen && !dateUnknown && <AvailabilityCalendar value={date} idPrefix={fid('cal')} onSelect={(d) => {
                setDate(d);
                setErrors((p) => { const n = { ...p }; delete n.date; return n; });
              }} />}
            </div></>}
            <label className="check check-inline"><input type="checkbox" name="date_unknown" checked={dateUnknown}
              onChange={(e) => { setDateUnknown(e.currentTarget.checked); setErrors((p) => { const n = { ...p }; delete n.date; return n; }); }} /> {copy.dateUnknown}</label>
            {err('date')}
            {full && dateUnknown && (
              <div className="field reveal">
                <label htmlFor={fid('date_rough')}>Roughly when?</label>
                <input className="input" type="text" id={fid('date_rough')} name="date_rough" placeholder="For example, summer 2027" />
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor={fid('venue')}>{copy.venue}</label>
            <span className="hint" id={fid('venue-hint')}>Just the name and town is fine.</span>
            <input className="input" type="text" id={fid('venue')} name="venue" autoComplete="off" disabled={venueUnknown && copy.venueUnknown !== null} aria-describedby={fid('venue-hint')} />
            {copy.venueUnknown !== null && (
              <label className="check check-inline"><input type="checkbox" name="venue_unknown" checked={venueUnknown} onChange={(e) => setVenueUnknown(e.currentTarget.checked)} /> {copy.venueUnknown}</label>
            )}
          </div>
        </fieldset>

        {guests && (
          <fieldset>
            <legend>The little guests</legend>
            <div className="field">
              <label htmlFor={fid('count')}>{copy.count}</label>
              <select className="input" id={fid('count')} name="guest_count">
                {(who === 'guest' ? GUEST_COUNTS : COUNTS).map(([v, l]) => <option key={v || 'none'} value={v}>{l}</option>)}
              </select>
            </div>
            <fieldset className="field" data-verify="Please confirm these age bands, and the youngest and oldest ages you look after.">
              <legend className="field-label sub-legend">Roughly what ages?</legend>
              <span className="hint">Tick any that apply. We don’t need names or any other details about the children at this stage.</span>
              <div className="check-grid three">
                {AGE_BANDS.map(([v, l]) => <label className="check" key={v}><input type="checkbox" name="bands" value={v} /> {l}</label>)}
              </div>
            </fieldset>
          </fieldset>
        )}

        <fieldset>
          <legend>Childcare needs</legend>
          <fieldset className="field">
            <legend className="field-label sub-legend">Which parts of the day?</legend>
            <div className="check-grid three">
              {MOMENTS.map(([v, l]) => <label className="check" key={v}><input type="checkbox" name="moments" value={v} checked={moments.includes(v)}
                onChange={(e) => { const on = e.currentTarget.checked; setMoments((m) => on ? [...m, v] : m.filter((x) => x !== v)); }} /> {l}</label>)}
            </div>
          </fieldset>
          {services.length > 0 && (
            <fieldset className="field" data-verify="Please confirm the services and options on your menu.">
              <legend className="field-label sub-legend">Which services would you like to talk about?</legend>
              <span className="hint">From our menu. Tick any that apply. Prices are set out in your plan, and ticking doesn’t book anything.</span>
              <div className="check-list">{/* one per line: the menu names are longer than the other tick-box answers */}
                {services.map(([v, l]) => <label className="check" key={v}><input type="checkbox" name="services" value={v} /> {l}</label>)}
              </div>
            </fieldset>
          )}
          <div className="field">
            <label htmlFor={fid('message')}>{copy.message}</label>
            <span className="hint" id={fid('msg-hint')}>For example, a quiet space for naps, or activities for older children. Please don’t include children’s names, or medical, support or safeguarding details. We’ll talk about those with each family directly.</span>
            <textarea className="input" id={fid('message')} name="message" rows={4} aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy('message', fid('msg-hint'))} onChange={() => recheck('message')} />
            {err('message')}
          </div>
        </fieldset>

        <fieldset>
          <legend>Your details</legend>
          <span className="hint legend-hint">The grown-up we should reply to.</span>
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
          {copy.org && (
            <div className="field">
              <label htmlFor={fid('org')}>Company or organisation</label>
              <input className="input" id={fid('org')} name="organisation"/>
            </div>
          )}
          {full && (
            <div className="field">
              <label htmlFor={fid('tel')}>Phone number</label>
              <span className="hint" id={fid('tel-hint')}>Only if you’d like a call.</span>
              <input className="input" id={fid('tel')} name="phone" type="tel" autoComplete="tel" aria-describedby={fid('tel-hint')} />
            </div>
          )}
        </fieldset>


        <input type="hidden" name="route" value={routeFor(who, Boolean(date) && !dateUnknown)} />

        <div className="honey" aria-hidden="true">
          <label htmlFor={fid('hp')}>Leave this empty</label>
          <input id={fid('hp')} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </div>

        {useCheck && (
          <div className="field turnstile-field" data-turnstile-field="">
            <span className="hint" id={fid('check-hint')}>A quick check that this isn’t spam, run by Cloudflare.</span>
            <div ref={checkRef} className="turnstile" aria-describedby={fid('check-hint')} />
            {(check === 'blocked' || check === 'failed') && <p className="field-error" role="alert" data-check-error="">{check === 'blocked' ? CHECK_BLOCKED : CHECK_FAILED}</p>}
          </div>
        )}

        <div className="form-foot">
          <div className="send-error" role="alert" tabIndex={-1} ref={sendErrorRef} hidden={!sendFailed}>
            <h2>Sorry, that didn’t send</h2>
            <p>{failText || 'Nothing you’ve typed has been lost. Please try again in a moment. If it still won’t send, use the contact details at the bottom of the page.'}</p>
          </div>
          <button className="btn" type="submit" aria-busy={busy ? 'true' : 'false'} disabled={busy}>{busy ? 'Sending…' : 'Send your enquiry'}</button>
          <p>Sending this doesn’t confirm that childcare is available or reserve a date. We’ll only use your details to reply and talk it through with you. <a href={`${base}/privacy`}>Privacy notice</a>.</p>
        </div>
        </div>

        <div className="thanks" role="status" aria-live="polite" tabIndex={-1} ref={thanksRef} data-enquiry-result="">
        {thanks && (
          <>
            <div className="date-card">
              <Sprig />
              <p className="date-card-for">{cardFor(thanks.who)}</p>
              <h2 className="date-card-title">A date to remember</h2>
              <p className="date-card-date">{thanks.date}</p>
              <p className="date-card-status">Enquiry received</p>
              <p className="date-card-body">Thank you{thanks.first ? `, ${thanks.first},` : ''} for telling us about the celebration. {COPY[thanks.who].thanks}</p>
              <p className="date-card-note">Childcare arrangements are yet to be confirmed.{thanks.date !== 'Date to be decided' && <span data-confirm-note=""> We’ll be in touch to confirm your date.</span>} This card isn’t a booking and doesn’t reserve the date.</p>
            </div>
            <p className="date-card-save">
              <button type="button" className="btn btn-quiet" onClick={async () => {
                setSaved('saving');
                const ok = await downloadDateCard(cardText(thanks)).catch(() => false);
                setSaved(ok ? 'saved' : 'failed');
              }}>Download this card</button>
              <span className="hint" aria-live="polite">{saved === 'saved' ? 'Saved as a picture to your device.' : saved === 'failed' ? "Sorry, that didn’t save. You can take a screenshot instead." : 'Made on your device. Nothing is uploaded.'}</span>
            </p>
            <p className="ack">{thanks.ack}</p>
            {COPY[thanks.who].terms && <p className="thanks-small"><span className="fact" data-fact="" data-fact-status={bookingTerms.status}>{bookingTerms.text}{bookingTerms.flagged && <span className="fact-flag" title={bookingTerms.note}> ({FLAG_LABELS[bookingTerms.status]})</span>}</span></p>}
            <p className="thanks-actions"><a className="btn btn-quiet" href={`${base}/our-childcare`}>Read about our childcare</a> <a className="text-link" href={base}>Back to the home page</a></p>
          </>
        )}
        </div>
      </form>
    </div>
  );
}
