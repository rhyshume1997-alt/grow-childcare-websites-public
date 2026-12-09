// Grow live enquiry handler (a Vercel function). OFF unless every setting below is present, so a normal preview stays simulated.
//
// Settings (Vercel project, Settings, Environment Variables). None of them is ever written into this repository:
//   GROW_ENQUIRY_LIVE         "1" to switch it on. Anything else, or missing, and the function answers "not live" and sends nothing.
//   RESEND_API_KEY            the Resend API key (a secret).
//   GROW_ENQUIRY_FROM         the sender, on a domain verified in Resend, for example: Grow Childcare <enquiries@your-verified-domain>
//   GROW_ENQUIRY_ROUTES_JSON  where each route goes, one line of JSON, every route optional: {"general":"...","recruitment":"...","training":"...","professional":"..."}
//                             A route with no mailbox set takes no messages (the form says so): nothing is ever sent to a different route by guesswork.
//   GROW_ENQUIRY_ORIGINS      optional, comma separated extra allowed site addresses (the site's own address is always allowed)
//   GROW_TURNSTILE_SITE_KEY   required once live (the public key; the widget is built with it). If it or the secret is missing the function refuses to send.
//   GROW_TURNSTILE_SECRET_KEY required once live (a secret). Every post must carry a valid Cloudflare Turnstile token (field "cf-turnstile-response"), checked with
//                             Cloudflare BEFORE any email is sent. Fails closed: a missing or invalid token, or Cloudflare not answering, is a 403 and nothing is sent.
//                             When it is not set there is no check, so dev builds and the simulation work with no keys. (The matching public site key,
//                             GROW_TURNSTILE_SITE_KEY, is read at BUILD by the page, never by this function.) No token, IP address or Cloudflare answer is stored or logged.
//   GROW_ENQUIRY_ACK          optional, "1" to also send the sender a short "we have it" email. OFF by default: anyone can post any email address to this
//                             function, so an automatic email to that address could be misused to send text to strangers from the sending domain.
//
// What it does: checks the message, then sends a plain text email through Resend to the route's mailbox (Reply-To is the sender) and, only if
// GROW_ENQUIRY_ACK=1, a short "we have it" email to the sender (it never contains the name or message they typed). It stores nothing, keeps no log of
// names, emails or messages, and collects nothing sensitive. The two customer routes (cass, wedding) are links out to those businesses' own websites:
// the handler refuses them, so a customer message is never emailed to Grow.
// It is self-contained on purpose (no workspace imports) so Vercel can bundle it on its own.

const MAX_BODY = 8 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map(); // ip -> timestamps. Best effort only: each function instance has its own memory.

const SENSITIVE = ['medical', 'medication', 'allergies', 'diagnosis', 'additional_support', 'asn', 'safeguarding', 'social_work', 'cv', 'resume', 'attachment', 'file'];
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;
const HONEYPOT = 'company_website';
const ROUTE_LABELS = {
  general: 'General enquiries',
  recruitment: 'Recruitment',
  training: 'Training and development',
  professional: 'School, professional or partner enquiries',
};
const LINK_OUT = ['cass', 'wedding'];

const own = (obj, key) => Object.hasOwn(obj, key);
const clean = (v, max) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, ' ');

// DESIGN EXPERIMENT REV 1: enquiries are hard-wired simulated. No environment setting can switch live sending on, so nothing is ever emailed from this build.
export const EXPERIMENT_SIMULATED = true;
export function readSettings(env = process.env) {
  if (EXPERIMENT_SIMULATED) return { live: false, why: 'experiment_simulated' };
  if (env.GROW_ENQUIRY_LIVE !== '1') return { live: false, why: 'switch_off' };
  if (!env.RESEND_API_KEY) return { live: false, why: 'no_key' };
  if (!env.GROW_ENQUIRY_FROM) return { live: false, why: 'no_sender' };
  let routes;
  try { routes = JSON.parse(env.GROW_ENQUIRY_ROUTES_JSON ?? ''); } catch { return { live: false, why: 'bad_routes' }; }
  if (!routes || typeof routes !== 'object' || Array.isArray(routes) || Object.keys(routes).length === 0) return { live: false, why: 'bad_routes' };
  for (const [k, v] of Object.entries(routes)) {
    if (!own(ROUTE_LABELS, k) || !EMAIL.test(String(v))) return { live: false, why: 'bad_routes' };
  }
  const origins = String(env.GROW_ENQUIRY_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { live: true, key: env.RESEND_API_KEY, from: env.GROW_ENQUIRY_FROM, routes, origins, ack: env.GROW_ENQUIRY_ACK === '1', turnstileSecret: env.GROW_TURNSTILE_SECRET_KEY || null, turnstileSite: Boolean(env.GROW_TURNSTILE_SITE_KEY) };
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

// Cloudflare Turnstile server check. Fail closed: anything other than a clear "success: true" is a refusal. No remoteip is sent, nothing is logged.
export async function turnstileOk(secret, token, fetchImpl) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }).toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const json = await res.json();
    return json?.success === true;
  } catch {
    return false;
  }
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
        `A new enquiry came in through the Grow Childcare website.`,
        ``,
        `Topic: ${label}`,
        `Name: ${name}`,
        `Email: ${email}`,
        ``,
        message ? `Message:\n${message}` : 'No message was added.',
        ``,
        `Reply to this email to answer the sender directly.`,
      ].join('\n'),
    },
    acknowledge: {
      to: [email],
      reply_to: to,
      subject: 'We have your message',
      text: [
        `Thank you for getting in touch with Grow Childcare. We have passed your message to the team (${label}), and someone will be in touch.`,
        ``,
        `Please do not send medical or personal details, or a CV, by email: we will talk about those with you directly.`,
      ].join('\n'),
    },
  };
}

const reply = (res, status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };

export async function handle(req, res, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (req.method !== 'POST') { res.setHeader?.('Allow', 'POST'); return reply(res, 405, { ok: false, reason: 'method' }); }
  const settings = readSettings(env);
  if (!settings.live) return reply(res, 503, { ok: false, reason: 'not_live' });
  // A live form needs BOTH Turnstile keys. If either is missing it refuses to send anything (fails closed) rather than take unchecked messages.
  if (!settings.turnstileSecret || !settings.turnstileSite) return reply(res, 503, { ok: false, reason: 'captcha_not_set' });
  if (!sameSite(req, settings)) return reply(res, 403, { ok: false, reason: 'origin' });
  if (!/^application\/json\b/i.test(String(req.headers?.['content-type'] ?? ''))) return reply(res, 415, { ok: false, reason: 'type' });

  let input = req.body;
  if (typeof input === 'string') { if (input.length > MAX_BODY) return reply(res, 413, { ok: false, reason: 'size' }); try { input = JSON.parse(input); } catch { input = null; } }
  if (!input || typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > MAX_BODY) return reply(res, 400, { ok: false, reason: 'body' });

  if (clean(input[HONEYPOT], 200) !== '') return reply(res, 200, { ok: true }); // a bot sees the same answer and nothing is sent
  const errors = validate(input);
  if (Object.keys(errors).length) return reply(res, 422, { ok: false, reason: 'invalid', errors });

  const requested = oneLine(input.route, 80);
  if (LINK_OUT.includes(requested)) return reply(res, 422, { ok: false, reason: 'link_out' }); // customers use those businesses' own websites

  const ip = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip, now)) return reply(res, 429, { ok: false, reason: 'slow_down' });

  // Cloudflare Turnstile, when its secret is set: checked after the cheap checks and the rate limit, and BEFORE any email. Fails closed.
  if (settings.turnstileSecret && !(await turnstileOk(settings.turnstileSecret, input['cf-turnstile-response'], fetchImpl))) return reply(res, 403, { ok: false, reason: 'captcha' });

  // Own-key lookup only ("constructor", "__proto__" and the like are not routes). An unknown route is treated as general; a route
  // with no mailbox set takes no messages, and nothing is redirected to another route by guesswork.
  const route = own(ROUTE_LABELS, requested) ? requested : 'general';
  if (!own(settings.routes, route)) return reply(res, 422, { ok: false, reason: 'route_not_set' });
  const mail = buildEmails(settings, route, input);
  const idem = `grow-${now}-${Math.random().toString(36).slice(2, 10)}`;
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
