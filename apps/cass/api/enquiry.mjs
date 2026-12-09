// CASS live enquiry handler (a Vercel function). OFF unless every setting below is present, so a normal preview stays simulated.
//
// Settings (Vercel project, Settings, Environment Variables). None of them is ever written into this repository:
//   CASS_ENQUIRY_LIVE         "1" to switch it on. Anything else, or missing, and the function answers "not live" and sends nothing.
//   RESEND_API_KEY            the Resend API key (a secret).
//   CASS_ENQUIRY_FROM         the sender, on a domain verified in Resend, for example: Clarkston After School <enquiries@your-verified-domain>
//   CASS_ENQUIRY_ROUTES_JSON  where each route goes, one line of JSON: {"cass-general":"...","riverside":"...", ...} (see CONTENT-GUIDE.md)
//   CASS_TURNSTILE_SECRET_KEY required when live (a secret). Every post must carry a valid Cloudflare Turnstile token (field "cf-turnstile-response"), checked with
//                             Cloudflare before anything is sent. If Cloudflare cannot be reached the post is refused (fails closed).
//   CASS_TURNSTILE_SITE_KEY   required when live. The matching public key, read when the site is built (it makes the form show the check) and here.
//                             If either Turnstile setting is missing while the switch is on, nothing is sent: the function answers 503 "turnstile_not_configured".
//   CASS_ENQUIRY_ORIGINS      optional, comma separated extra allowed site addresses (the site's own address is always allowed)
//   CASS_ENQUIRY_ACK          optional, "1" to also send the parent a short "we have it" email. OFF by default: anyone can post any email address to this
//                             function, so an automatic email to that address could be misused to send text to strangers from the sending domain.
//
// What it does: checks the message, then sends a plain text email through Resend to the route's mailbox (Reply-To is the parent), and, only if
// CASS_ENQUIRY_ACK=1, a short "we have it" email to the parent (it never contains the name or message the visitor typed). It stores nothing, keeps no log of names, emails or messages, and collects nothing sensitive.
// It is self-contained on purpose (no workspace imports) so Vercel can bundle it on its own.

const MAX_BODY = 8 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map(); // ip -> timestamps. Best effort only: each function instance has its own memory.

const SENSITIVE = ['medical', 'medication', 'allergies', 'diagnosis', 'additional_support', 'asn', 'safeguarding', 'social_work', 'cv', 'attachment', 'file'];
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;
const HONEYPOT = 'company_website';
const ROUTE_LABELS = {
  'cass-general': 'General enquiries',
  riverside: 'Riverside',
  carlibar: 'Carlibar',
  netherlee: 'Netherlee',
  'st-clares-and-calderwood-lodge': 'St Clare’s and Calderwood Lodge',
  eaglesham: 'Eaglesham',
  giffnock: 'Giffnock',
  'holiday-club': 'Holiday club',
};

const own = (obj, key) => Object.hasOwn(obj, key);
const clean = (v, max) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, ' ');

// DESIGN EXPERIMENT REV 1 (branch cass/experiment-rev1): this branch must never email anyone, because the Preview environment holds real staff mailboxes.
// So the handler is hard-wired off. No environment setting (CASS_ENQUIRY_LIVE, RESEND_API_KEY, the routes, Turnstile) can switch it on: readSettings
// ignores them and always answers "not live", so handle() replies 503 before it reads the body, checks Turnstile or calls Resend.
// The live code below is kept only so the file still matches the main line; it is unreachable here. test/experiment-simulated.test.mjs proves it.
export const EXPERIMENT_HARD_SIMULATED = true;

export function readSettings(env = process.env) {
  if (EXPERIMENT_HARD_SIMULATED) return { live: false, why: 'experiment_simulated' };
  if (env.CASS_ENQUIRY_LIVE !== '1') return { live: false, why: 'switch_off' };
  if (!env.RESEND_API_KEY) return { live: false, why: 'no_key' };
  if (!env.CASS_ENQUIRY_FROM) return { live: false, why: 'no_sender' };
  let routes;
  try { routes = JSON.parse(env.CASS_ENQUIRY_ROUTES_JSON ?? ''); } catch { return { live: false, why: 'bad_routes' }; }
  if (!routes || typeof routes !== 'object' || Array.isArray(routes) || !own(routes, 'cass-general') || !EMAIL.test(String(routes['cass-general']))) return { live: false, why: 'bad_routes' };
  for (const [k, v] of Object.entries(routes)) {
    if (!own(ROUTE_LABELS, k) || !EMAIL.test(String(v))) return { live: false, why: 'bad_routes' };
  }
  // Fail closed: a live form must have BOTH Turnstile settings. A missing secret or site key means nothing is sent, instead of quietly skipping the check.
  if (!env.CASS_TURNSTILE_SECRET_KEY || !env.CASS_TURNSTILE_SITE_KEY) return { live: false, why: 'no_turnstile' };
  const origins = String(env.CASS_ENQUIRY_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { live: true, key: env.RESEND_API_KEY, from: env.CASS_ENQUIRY_FROM, routes, origins, ack: env.CASS_ENQUIRY_ACK === '1', turnstile: env.CASS_TURNSTILE_SECRET_KEY };
}

export function validate(input) {
  const errors = {};
  if (oneLine(input.name, 200).length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL.test(oneLine(input.email, 254))) errors.email = 'Please enter an email address we can reply to, like name@example.com.';
  if (String(input.message ?? '').trim().length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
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

async function resendSend(settings, payload, idem, fetchImpl) {
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idem },
    body: JSON.stringify({ from: settings.from, ...payload }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`resend_${res.status}`);
}

export function buildEmails(settings, route, input) {
  const label = ROUTE_LABELS[route];
  const name = oneLine(input.name, 200);
  const email = oneLine(input.email, 254);
  const message = clean(input.message, 2000);
  const to = settings.routes[route];
  return {
    label,
    notify: {
      to: [to],
      reply_to: email,
      subject: `Website enquiry: ${label}`,
      text: [
        `A new enquiry came in through the Clarkston After School Service website.`,
        ``,
        `Service: ${label}`,
        `Name: ${name}`,
        `Email: ${email}`,
        ``,
        message ? `Message:\n${message}` : 'No message was added.',
        ``,
        `Reply to this email to answer the parent directly.`,
      ].join('\n'),
    },
    acknowledge: {
      to: [email],
      reply_to: to,
      subject: 'We have your enquiry',
      text: [
        `Thank you for getting in touch with Clarkston After School Service. We have passed your enquiry to the ${label} team, and someone will be in touch.`,
        ``,
        `This email is not a booking confirmation. Please do not send medical or support needs by email: we will talk about those with you directly.`,
      ].join('\n'),
    },
  };
}

// Cloudflare Turnstile. Fails closed: a missing or wrong token, an error from Cloudflare, a timeout or an answer we cannot read all mean "not verified".
// Nothing is stored or logged: not the token, not the visitor's address (it is never sent), not Cloudflare's answer.
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
async function verifyTurnstile(secret, token, fetchImpl) {
  if (typeof token !== 'string' || token.length < 1 || token.length > 2048) return false;
  try {
    const res = await fetchImpl(SITEVERIFY, { method: 'POST', body: new URLSearchParams({ secret, response: token }), signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const out = await res.json();
    return out?.success === true;
  } catch { return false; }
}

const reply = (res, status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };

export async function handle(req, res, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (req.method !== 'POST') { res.setHeader?.('Allow', 'POST'); return reply(res, 405, { ok: false, reason: 'method' }); }
  const settings = readSettings(env);
  if (!settings.live) return reply(res, 503, { ok: false, reason: settings.why === 'no_turnstile' ? 'turnstile_not_configured' : 'not_live' });
  if (!sameSite(req, settings)) return reply(res, 403, { ok: false, reason: 'origin' });
  if (!/^application\/json\b/i.test(String(req.headers?.['content-type'] ?? ''))) return reply(res, 415, { ok: false, reason: 'type' });

  let input = req.body;
  if (typeof input === 'string') { if (input.length > MAX_BODY) return reply(res, 413, { ok: false, reason: 'size' }); try { input = JSON.parse(input); } catch { input = null; } }
  if (!input || typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > MAX_BODY) return reply(res, 400, { ok: false, reason: 'body' });

  if (clean(input[HONEYPOT], 200) !== '') return reply(res, 200, { ok: true }); // a bot sees the same answer and nothing is sent
  const errors = validate(input);
  if (Object.keys(errors).length) return reply(res, 422, { ok: false, reason: 'invalid', errors });

  const ip = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip, now)) return reply(res, 429, { ok: false, reason: 'slow_down' });

  if (settings.turnstile && !(await verifyTurnstile(settings.turnstile, input['cf-turnstile-response'], fetchImpl))) return reply(res, 403, { ok: false, reason: 'verify' }); // before any email

  const requested = oneLine(input.route, 80);
  const route = own(ROUTE_LABELS, requested) && own(settings.routes, requested) ? requested : 'cass-general';
  const mail = buildEmails(settings, route, input);
  const idem = `cass-${now}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    await resendSend(settings, mail.notify, `${idem}-n`, fetchImpl);
  } catch {
    return reply(res, 502, { ok: false, reason: 'send_failed' }); // nothing reached the team, so the form says so
  }
  let acknowledged = false;
  if (settings.ack) {
    try { await resendSend(settings, mail.acknowledge, `${idem}-a`, fetchImpl); acknowledged = true; } catch { /* the team has it: a missed "we have it" email is not a failed enquiry */ }
  }
  return reply(res, 200, { ok: true, label: mail.label, acknowledged });
}

export default function handler(req, res) { return handle(req, res); }
