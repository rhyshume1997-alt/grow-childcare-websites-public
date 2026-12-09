// Public availability for the "Book your date" calendar (a Vercel function). It answers ONLY date -> state:
//   { "dates": { "2027-06-05": "booked", "2027-06-26": "limited" } }   (every date not listed is available)
// No names, emails, venues, enquiry ids or counts, ever. OFF unless WCS_BOOKINGS_LIVE=1 and the store is set up: then it answers
// 503 and the calendar keeps using the sample data bundled with the site. If the store can't be reached it answers 503 too.
import { storeFrom } from './_lib/store.mjs';
import { publicStates } from './_lib/bookings.mjs';
import { experimentOptions } from './_lib/experiment.mjs';

function reply(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', cache ?? 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

export async function handle(req, res, { env = process.env, fetchImpl = fetch, now = Date.now(), store } = {}) {
  if (req.method !== 'GET') { res.setHeader?.('Allow', 'GET'); return reply(res, 405, { ok: false, reason: 'method' }); }
  if (env.WCS_BOOKINGS_LIVE !== '1') return reply(res, 503, { ok: false, reason: 'not_live' });
  const s = store === undefined ? storeFrom(env, fetchImpl) : store;
  if (!s) return reply(res, 503, { ok: false, reason: 'not_set_up' });
  try {
    const dates = await publicStates(s, now);
    return reply(res, 200, { ok: true, dates }, 'public, max-age=0, s-maxage=60, stale-while-revalidate=60');
  } catch {
    return reply(res, 503, { ok: false, reason: 'store_down' });
  }
}

// Design Experiment Rev 1: the deployed entry ignores process.env and has no network (api/_lib/experiment.mjs).
export default function handler(req, res) { return handle(req, res, experimentOptions()); }
