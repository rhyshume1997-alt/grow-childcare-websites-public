// Wedding Crèche Scotland live enquiry handler (a Vercel function), on the same pattern as the CASS handler. OFF unless every
// setting below is present, so a normal preview stays simulated.
//
// Settings (Vercel project, Settings, Environment Variables). None of them is ever written into this repository:
//   WEDDING_ENQUIRY_LIVE         "1" to switch it on. Anything else, or missing, and the function answers "not live" and sends nothing.
//   RESEND_API_KEY               the Resend API key (a secret).
//   WEDDING_ENQUIRY_FROM         the sender, on a domain verified in Resend, for example: Wedding Crèche Scotland <enquiries@your-verified-domain>
//   WEDDING_ENQUIRY_ROUTES_JSON  where each route goes, one line of JSON: {"wedding-director":"<Lesley's address>","wedding-general":"<office address>"}
//                                "wedding-director" is required (wedding and event bookings go straight to Lesley). "wedding-general" is optional:
//                                without it, general enquiries go to Lesley too.
//   WEDDING_ENQUIRY_ORIGINS      optional, comma separated extra allowed site addresses (the site's own address is always allowed)
//   WEDDING_ENQUIRY_ACK          optional, "1" to also send the enquirer a short "we have it" email. OFF by default: anyone can post any email
//                                address to this function, so an automatic email to that address could be misused to send text to strangers.
//   WCS_TURNSTILE_SECRET_KEY     the Cloudflare Turnstile secret (a secret; WEDDING_TURNSTILE_SECRET_KEY, the older name, also works). When it is
//                                set, every enquiry must carry a Turnstile token (cf-turnstile-response) that Cloudflare confirms, checked before
//                                any email is sent or any date is held. Missing, invalid, or Cloudflare unreachable: refused (fail closed). Its
//                                partner WCS_TURNSTILE_SITE_KEY (or WEDDING_TURNSTILE_SITE_KEY) is read at build by the form.
//
// The booking system (Rhys, 9 Dec; docs/BOOKINGS.md). Separate from email, and also OFF unless switched on:
//   WCS_BOOKINGS_LIVE            "1" to switch it on. Then the Turnstile check is REQUIRED: without both Turnstile keys every enquiry is refused
//                                (no_check). An enquiry with a date puts a provisional hold on it in the private store (api/_lib), only after the
//                                check passes. A date Lesley has marked booked is refused (date_booked), whatever the page offered. If the store
//                                can't be reached, the enquiry is still emailed when email is on; with email off it is refused so nothing is lost.
//
// What it does: checks the enquiry, works out the route itself (the same rule as routeFor() in src/data/recipients.ts: anything about a
// particular wedding or event goes to Lesley, general questions to the office), then sends one plain text email through Resend to that
// route's mailbox (Reply-To is the enquirer). It carries the date and the services chosen on the form, and says it is an enquiry, not a
// booking, and that nothing has been paid. Only if WEDDING_ENQUIRY_ACK=1 does the enquirer get a short "we have it" email, which never
// contains the name or the message they typed. Without the booking system it stores nothing; it never logs anything about the enquirer.
// It imports no workspace or app code (only its own api/_lib files) so Vercel can bundle it on its own. The option lists below must match the
// form's (src/lib/enquiryOptions.ts) and the menu's (src/data/menu.ts): a test checks they do.

import { storeFrom } from './_lib/store.mjs';
import { recordEnquiry } from './_lib/bookings.mjs';
import { experimentOptions } from './_lib/experiment.mjs';

const MAX_BODY = 12 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map(); // ip -> timestamps. Best effort only: each function instance has its own memory.

export const DIRECTOR_ROUTE = 'wedding-director';
export const OFFICE_ROUTE = 'wedding-general';
export const ROUTE_LABELS = { [DIRECTOR_ROUTE]: 'Lesley (wedding and event bookings)', [OFFICE_ROUTE]: 'the Grow Childcare office (general enquiries)' };

const SENSITIVE = ['medical', 'medication', 'allergies', 'diagnosis', 'additional_support', 'asn', 'safeguarding', 'social_work', 'cv', 'attachment', 'file'];
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;
const HONEYPOT = 'company_website';
const TURNSTILE_FIELD = 'cf-turnstile-response';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// The answers the form can give. Anything not listed here never reaches an email.
export const ENQUIRERS = { couple: 'Getting married', guest: 'A guest at the wedding', family: 'Family helping organise the wedding', planner: 'A wedding planner or event organiser', venue: 'A venue', other: 'Other' };
export const MOMENTS = { ceremony: 'Ceremony', reception: 'Drinks reception', breakfast: 'Wedding breakfast', speeches: 'Speeches', evening: 'Evening', unsure: 'Not sure yet' };
export const AGE_BANDS = { 'under-1': 'Under 1', '1-2': '1 to 2', '3-5': '3 to 5', '6-8': '6 to 8', '9-12': '9 to 12', unsure: 'Not sure yet' };
export const COUNTS = { '1': '1', '2': '2', '3': '3', '4+': '4 or more', '1-5': '1 to 5', '6-10': '6 to 10', '11-20': '11 to 20', '21-30': '21 to 30', '30+': 'More than 30', unsure: 'Not sure yet' };
// The service menu (src/data/menu.ts): the starter package and the options. Names only, never prices.
export const SERVICES = { starter: 'Starter package', practitioners: 'Additional childcare practitioners', teepee: 'Teepee hire', 'party-bags': 'Party bags', equipment: 'Additional toys, games and equipment' };

const own = (obj, key) => Object.hasOwn(obj, key);
const clean = (v, max) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, ' ');
const list = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).map((x) => oneLine(x, 40));
const picked = (v, options) => [...new Set(list(v).filter((x) => own(options, x)))].map((x) => options[x]);
const ticked = (v) => ['on', 'true', '1', 'yes'].includes(oneLine(v, 8).toLowerCase());

/** The date as given, only if it is a real calendar date (yyyy-mm-dd). Shown in words, never treated as reserved. */
export function dateInWords(v) {
  const s = oneLine(v, 40); // the whole value must be the date: anything after it makes it not a date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) return '';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '');
}

/** The same rule as routeFor() in src/data/recipients.ts, worked out here so the browser cannot choose the mailbox. */
export function routeFor(who, hasDate) {
  if (['couple', 'family', 'planner', 'guest'].includes(who)) return DIRECTOR_ROUTE;
  if (who === 'venue' && hasDate) return DIRECTOR_ROUTE;
  return OFFICE_ROUTE;
}

export function readSettings(env = process.env) {
  if (env.WEDDING_ENQUIRY_LIVE !== '1') return { live: false, why: 'switch_off' };
  if (!env.RESEND_API_KEY) return { live: false, why: 'no_key' };
  if (!env.WEDDING_ENQUIRY_FROM) return { live: false, why: 'no_sender' };
  let routes;
  try { routes = JSON.parse(env.WEDDING_ENQUIRY_ROUTES_JSON ?? ''); } catch { return { live: false, why: 'bad_routes' }; }
  if (!routes || typeof routes !== 'object' || Array.isArray(routes) || !own(routes, DIRECTOR_ROUTE) || !EMAIL.test(String(routes[DIRECTOR_ROUTE]))) return { live: false, why: 'bad_routes' };
  for (const [k, v] of Object.entries(routes)) {
    if (!own(ROUTE_LABELS, k) || !EMAIL.test(String(v))) return { live: false, why: 'bad_routes' };
  }
  const origins = String(env.WEDDING_ENQUIRY_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { live: true, key: env.RESEND_API_KEY, from: env.WEDDING_ENQUIRY_FROM, routes, origins, ack: env.WEDDING_ENQUIRY_ACK === '1', turnstileSecret: turnstileSecretOf(env) };
}

const turnstileSecretOf = (env) => (env.WCS_TURNSTILE_SECRET_KEY || env.WEDDING_TURNSTILE_SECRET_KEY || '').trim();
const turnstileSiteKeyOf = (env) => (env.WCS_TURNSTILE_SITE_KEY || env.WEDDING_TURNSTILE_SITE_KEY || '').trim();

/** The booking system's settings. `checkReady` is false when either Turnstile key is missing: then nothing is accepted. */
export function readBookings(env = process.env, fetchImpl = fetch) {
  if (env.WCS_BOOKINGS_LIVE !== '1') return { on: false };
  const turnstileSecret = turnstileSecretOf(env);
  return { on: true, checkReady: Boolean(turnstileSecret && turnstileSiteKeyOf(env)), turnstileSecret, store: storeFrom(env, fetchImpl) };
}

export function validate(input) {
  const errors = {};
  if (oneLine(input.name, 200).length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL.test(oneLine(input.email, 254))) errors.email = 'Please enter an email address we can reply to, like name@example.com.';
  if (String(input.message ?? '').trim().length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
  if (oneLine(input.date, 40) && !dateInWords(input.date)) errors.date = 'Please enter the date as day, month and year.';
  for (const key of Object.keys(input)) if (SENSITIVE.includes(key.toLowerCase())) errors[key] = 'This form does not collect that information. We will talk about it with you directly.';
  return errors;
}

function sameSite(req, settings) {
  const origin = String(req.headers?.origin ?? '');
  if (!origin) return false;
  let host;
  try { host = new URL(origin).host; } catch { return false; }
  if (host === String(req.headers?.host ?? '')) return true;
  return settings.origins.includes(origin);
}

function limited(ip, now) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) { hits.set(ip, recent); return true; }
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return false;
}

/** Cloudflare Turnstile: is this token good? Form-encoded secret and response only (no remote IP). A short timeout, and any failure is a no.
 *  Nothing about the token, the visitor or Cloudflare's answer is stored or logged. */
export async function turnstileOk(secret, token, fetchImpl = fetch) {
  const response = typeof token === 'string' ? token.trim() : '';
  if (!response || response.length > 2048) return false;
  try {
    const res = await fetchImpl(SITEVERIFY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response }).toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const answer = await res.json();
    return answer?.success === true;
  } catch {
    return false;
  }
}

async function resendSend(settings, payload, idem, fetchImpl) {
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idem },
    body: JSON.stringify({ from: settings.from, ...payload }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`resend_${res.status}`);
}

/** Which route an enquiry takes, and the mailbox: a route with no mailbox set goes to Lesley. */
export function routeOf(settings, input) {
  const who = oneLine(input.enquirer, 20);
  const hasDate = Boolean(dateInWords(input.date)) && !ticked(input.date_unknown);
  const route = routeFor(own(ENQUIRERS, who) ? who : '', hasDate);
  return own(settings.routes, route) ? route : DIRECTOR_ROUTE;
}

/** What Lesley sees about an enquiry in /admin (kept privately in the store). The same cleaned answers as the email. */
export function detailsOf(input) {
  const who = oneLine(input.enquirer, 20);
  const count = oneLine(input.guest_count, 10);
  return {
    name: oneLine(input.name, 200),
    email: oneLine(input.email, 254),
    phone: oneLine(input.phone, 40),
    organisation: oneLine(input.organisation, 120),
    enquirer: own(ENQUIRERS, who) ? ENQUIRERS[who] : '',
    date: ticked(input.date_unknown) ? '' : dateInWords(input.date),
    roughDate: oneLine(input.date_rough, 60),
    venue: ticked(input.venue_unknown) ? 'Not chosen yet' : oneLine(input.venue, 120),
    children: own(COUNTS, count) ? COUNTS[count] : '',
    ages: picked(input.bands, AGE_BANDS).join(', '),
    moments: picked(input.moments, MOMENTS).join(', '),
    services: picked(input.services, SERVICES).join(', '),
    message: clean(input.message, 2000),
  };
}

export function buildEmails(settings, route, input) {
  const label = ROUTE_LABELS[route];
  const name = oneLine(input.name, 200);
  const email = oneLine(input.email, 254);
  const message = clean(input.message, 2000);
  const to = settings.routes[route];
  const who = oneLine(input.enquirer, 20);
  const date = ticked(input.date_unknown) ? '' : dateInWords(input.date);
  const rough = oneLine(input.date_rough, 60);
  const venue = ticked(input.venue_unknown) ? 'Not chosen yet' : oneLine(input.venue, 120);
  const count = own(COUNTS, oneLine(input.guest_count, 10)) ? COUNTS[oneLine(input.guest_count, 10)] : '';
  const rows = [
    ['Who is enquiring', own(ENQUIRERS, who) ? ENQUIRERS[who] : 'Not answered'],
    ['Date', date || (rough ? `Not fixed yet (roughly ${rough})` : ticked(input.date_unknown) ? 'Not fixed yet' : 'Not given')],
    ['Venue', venue || 'Not given'],
    ['Roughly how many children', count],
    ['Rough ages', picked(input.bands, AGE_BANDS).join(', ')],
    ['Parts of the day', picked(input.moments, MOMENTS).join(', ')],
    ['Services of interest', picked(input.services, SERVICES).join(', ')],
    ['Name', name],
    ['Email', email],
    ['Phone', oneLine(input.phone, 40)],
    ['Organisation', oneLine(input.organisation, 120)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  return {
    label,
    notify: {
      to: [to],
      reply_to: email,
      subject: `${route === DIRECTOR_ROUTE ? 'Wedding childcare enquiry' : 'General enquiry'}${date ? ` for ${date}` : ''} (website)`,
      text: [
        'A new enquiry came in through the Wedding Crèche Scotland website.',
        '',
        ...rows,
        '',
        message ? `Message:\n${message}` : 'No message was added.',
        '',
        'This is an enquiry, not a booking. No date has been reserved and nothing has been paid.',
        'Reply to this email to answer the enquirer directly.',
      ].join('\n'),
    },
    acknowledge: {
      to: [email],
      reply_to: to,
      subject: 'We have your childcare enquiry',
      text: [
        'Thank you for getting in touch with Wedding Crèche Scotland. We have your enquiry, and we will be in touch to talk it through.',
        '',
        'This email is not a booking confirmation and does not reserve a date. There is nothing to pay. Please do not send medical or support needs by email: we will talk about those with you directly.',
      ].join('\n'),
    },
  };
}

const reply = (res, status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };

export async function handle(req, res, { env = process.env, fetchImpl = fetch, now = Date.now(), bookings: givenBookings } = {}) {
  if (req.method !== 'POST') { res.setHeader?.('Allow', 'POST'); return reply(res, 405, { ok: false, reason: 'method' }); }
  const settings = readSettings(env);
  const bookings = givenBookings ?? readBookings(env, fetchImpl);
  if (!settings.live && !bookings.on) return reply(res, 503, { ok: false, reason: 'not_live' });
  // The booking system never takes an enquiry without the spam check
  if (bookings.on && !bookings.checkReady) return reply(res, 503, { ok: false, reason: 'no_check', message: 'Enquiries can’t be sent from the website until the spam check is set up.' });
  const origins = settings.live ? settings : { origins: String(env.WEDDING_ENQUIRY_ORIGINS ?? '').split(',').map((x) => x.trim()).filter(Boolean) };
  if (!sameSite(req, origins)) return reply(res, 403, { ok: false, reason: 'origin' });
  if (!/^application\/json\b/i.test(String(req.headers?.['content-type'] ?? ''))) return reply(res, 415, { ok: false, reason: 'type' });

  let input = req.body;
  if (typeof input === 'string') { if (input.length > MAX_BODY) return reply(res, 413, { ok: false, reason: 'size' }); try { input = JSON.parse(input); } catch { input = null; } }
  if (!input || typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > MAX_BODY) return reply(res, 400, { ok: false, reason: 'body' });

  if (clean(input[HONEYPOT], 200) !== '') return reply(res, 200, { ok: true }); // a bot sees the same answer and nothing is sent or held
  const errors = validate(input);
  if (Object.keys(errors).length) return reply(res, 422, { ok: false, reason: 'invalid', errors });

  const ip = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip, now)) return reply(res, 429, { ok: false, reason: 'slow_down' });

  // The spam check comes before any email and before any date is held. With the booking system on it is required (checked above);
  // otherwise, without the secret (simulation, local builds), it is skipped.
  const secret = bookings.on ? bookings.turnstileSecret : settings.turnstileSecret;
  if (secret && !(await turnstileOk(secret, input[TURNSTILE_FIELD], fetchImpl))) return reply(res, 403, { ok: false, reason: 'challenge' });

  // The booking system: keep the enquiry privately for Lesley, and hold its date (provisional) unless the date is booked
  let saved = false;
  let held = false;
  if (bookings.on) {
    try {
      if (!bookings.store) throw new Error('no_store');
      const out = await recordEnquiry(bookings.store, detailsOf(input), { date: ticked(input.date_unknown) ? '' : oneLine(input.date, 40), now });
      if (!out.ok) return reply(res, 409, { ok: false, reason: 'date_booked', errors: { date: 'Sorry, that date is already booked. Please choose another date.' } });
      saved = true;
      held = out.held;
    } catch {
      // The store can't be reached. With email on, the enquiry still goes by email; with email off it would be lost, so it is refused.
      if (!settings.live) return reply(res, 503, { ok: false, reason: 'store_down' });
    }
  }
  if (!settings.live) return reply(res, 200, { ok: true, label: 'Lesley', acknowledged: false, held });

  const route = routeOf(settings, input);
  const mail = buildEmails(settings, route, input);
  const idem = `wcs-${now}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    await resendSend(settings, mail.notify, `${idem}-n`, fetchImpl);
  } catch {
    if (saved) return reply(res, 200, { ok: true, label: 'Lesley', acknowledged: false, held }); // Lesley has it in /admin
    return reply(res, 502, { ok: false, reason: 'send_failed' }); // nothing reached Lesley or the office, so the form says so
  }
  let acknowledged = false;
  if (settings.ack) {
    try { await resendSend(settings, mail.acknowledge, `${idem}-a`, fetchImpl); acknowledged = true; } catch { /* the enquiry arrived: a missed "we have it" email is not a failed enquiry */ }
  }
  return reply(res, 200, { ok: true, label: mail.label, acknowledged, held });
}

// Design Experiment Rev 1: the deployed entry ignores process.env and has no network (api/_lib/experiment.mjs).
export default function handler(req, res) { return handle(req, res, experimentOptions()); }
