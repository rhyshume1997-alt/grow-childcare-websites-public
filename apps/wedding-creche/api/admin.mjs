// Lesley's bookings admin (a Vercel function). One function for every admin action, to stay well inside the plan's function limit.
// OFF unless the booking system is on and set up: WCS_BOOKINGS_LIVE=1, the store (see _lib/store.mjs), ADMIN_PASSWORD and
// ADMIN_SESSION_SECRET. Otherwise every call answers "not set up yet" and /admin says so.
//
//   GET  ?action=session            { setup, signedIn, csrf? }
//   POST ?action=login    {password}  sets the session cookie (5 tries per IP per 15 minutes)
//   POST ?action=logout
//   GET  ?action=requests           the open requests, with the enquirers' details (private)
//   GET  ?action=calendar           date -> booked | limited
//   POST ?action=decide   {id, decision: accept | reject}
//   POST ?action=mark     {date, state: booked | available}
// Every POST needs this site's Origin and the session's CSRF token (X-CSRF-Token). Every answer is no-store and noindex.
// Nothing here logs a password, a token or anyone's details.
import { storeFrom } from './_lib/store.mjs';
import { publicStates, openRequests, decide, setMark } from './_lib/bookings.mjs';
import { authSettings, sameSecret, signSession, readSession, csrfFor, cookieValue, sessionCookie, clearedCookie, sameOrigin, clientIp, overLoginLimit } from './_lib/admin-auth.mjs';
import { experimentOptions } from './_lib/experiment.mjs';

const MAX_BODY = 4 * 1024;

function reply(res, status, body, cookie) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (cookie) res.setHeader('Set-Cookie', cookie);
  res.end(JSON.stringify(body));
}

export function adminSettings(env = process.env, fetchImpl = fetch) {
  if (env.WCS_BOOKINGS_LIVE !== '1') return null;
  const auth = authSettings(env);
  const store = storeFrom(env, fetchImpl);
  if (!auth || !store) return null;
  const origins = String(env.WEDDING_ENQUIRY_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { ...auth, store, origins };
}

function bodyOf(req) {
  let input = req.body;
  if (typeof input === 'string') { if (input.length > MAX_BODY) return null; try { input = JSON.parse(input); } catch { return null; } }
  if (input == null) return {};
  if (typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > MAX_BODY) return null;
  return input;
}
const actionOf = (req) => {
  if (req.query && typeof req.query.action === 'string') return req.query.action;
  try { return new URL(String(req.url ?? ''), 'http://local').searchParams.get('action') ?? ''; } catch { return ''; }
};

export async function handle(req, res, { env = process.env, fetchImpl = fetch, now = Date.now(), settings } = {}) {
  const s = settings === undefined ? adminSettings(env, fetchImpl) : settings;
  const action = actionOf(req);
  const method = req.method;
  if (method !== 'GET' && method !== 'POST') { res.setHeader?.('Allow', 'GET, POST'); return reply(res, 405, { ok: false, reason: 'method' }); }
  if (!s) return action === 'session' && method === 'GET' ? reply(res, 200, { setup: false, signedIn: false }) : reply(res, 503, { ok: false, reason: 'not_set_up' });

  const nonce = readSession(s.secret, cookieValue(req), now);

  try {
    if (action === 'session' && method === 'GET') return reply(res, 200, nonce ? { setup: true, signedIn: true, csrf: csrfFor(s.secret, nonce) } : { setup: true, signedIn: false });

    if (method === 'POST' && !sameOrigin(req, s.origins)) return reply(res, 403, { ok: false, reason: 'origin' });
    if (method === 'POST' && !/^application\/json\b/i.test(String(req.headers?.['content-type'] ?? ''))) return reply(res, 415, { ok: false, reason: 'type' });

    if (action === 'login' && method === 'POST') {
      const input = bodyOf(req);
      if (!input) return reply(res, 400, { ok: false, reason: 'body' });
      if (await overLoginLimit(s.store, s.secret, clientIp(req))) return reply(res, 429, { ok: false, reason: 'slow_down' });
      if (typeof input.password !== 'string' || !sameSecret(input.password, s.password)) return reply(res, 401, { ok: false, reason: 'wrong' });
      const token = signSession(s.secret, now);
      return reply(res, 200, { ok: true, csrf: csrfFor(s.secret, readSession(s.secret, token, now)) }, sessionCookie(token));
    }

    // Everything else needs a session, and a POST needs its CSRF token as well
    if (!nonce) return reply(res, 401, { ok: false, reason: 'signed_out' });
    if (method === 'POST' && !sameSecret(String(req.headers?.['x-csrf-token'] ?? ''), csrfFor(s.secret, nonce))) return reply(res, 403, { ok: false, reason: 'csrf' });

    if (action === 'logout' && method === 'POST') return reply(res, 200, { ok: true }, clearedCookie());
    if (action === 'requests' && method === 'GET') return reply(res, 200, { ok: true, requests: await openRequests(s.store, now) });
    if (action === 'calendar' && method === 'GET') return reply(res, 200, { ok: true, dates: await publicStates(s.store, now) });
    if (action === 'decide' && method === 'POST') {
      const input = bodyOf(req);
      if (!input) return reply(res, 400, { ok: false, reason: 'body' });
      const out = await decide(s.store, input.id, input.decision, now);
      return reply(res, out.ok ? 200 : out.reason === 'not_found' ? 404 : out.reason === 'conflict' ? 409 : 422, out);
    }
    if (action === 'mark' && method === 'POST') {
      const input = bodyOf(req);
      if (!input) return reply(res, 400, { ok: false, reason: 'body' });
      const out = await setMark(s.store, input.date, input.state, now);
      return reply(res, out.ok ? 200 : 422, out);
    }
    return reply(res, 404, { ok: false, reason: 'action' });
  } catch {
    return reply(res, 503, { ok: false, reason: 'store_down' });
  }
}

// Design Experiment Rev 1: the deployed entry ignores process.env and has no network (api/_lib/experiment.mjs).
export default function handler(req, res) { return handle(req, res, experimentOptions()); }
