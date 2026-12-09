// The booking rules for Wedding Crèche Scotland (Rhys, 9 Dec). Only Lesley manages bookings, in /admin.
//   - An enquiry with a date puts a PROVISIONAL hold on it. Publicly the date shows as "limited" and can still be chosen.
//   - Accept: the date becomes booked (greyed out, can't be chosen). Accepting twice changes nothing.
//   - Reject: that hold goes. With no other holds left, the date is available again.
//   - Lesley can mark any date booked, or available again, by hand. A booked date refuses new holds, whatever a stale page offers.
// Keys (all private, in the store from store.mjs):
//   wcs:enq:<id>     hash: status, date, created, json (the enquiry's details). Kept 400 days.
//   wcs:enqs         set of enquiry ids
//   wcs:holds:<date> set of provisional enquiry ids for that date
//   wcs:held         set of dates with at least one hold
//   wcs:booked       set of booked dates
// The public view (publicStates) is only date -> "booked" | "limited". Nothing about any enquirer ever leaves through it.
import { randomUUID } from 'node:crypto';

const KEEP_SECONDS = 400 * 24 * 60 * 60;
const K = {
  enq: (id) => `wcs:enq:${id}`,
  enqs: 'wcs:enqs',
  holds: (d) => `wcs:holds:${d}`,
  held: 'wcs:held',
  booked: 'wcs:booked',
};
export const PUBLIC_STATES = ['available', 'limited', 'booked'];
export const MARKS = ['booked', 'available'];
export const DECISIONS = ['accept', 'reject'];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A real calendar date written yyyy-mm-dd, or ''. */
export function isoDate(v) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : '';
}
/** Today in Scotland, yyyy-mm-dd. */
export const todayUK = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
export const isId = (v) => typeof v === 'string' && ID.test(v);

const pairs = (arr) => { const o = {}; for (let i = 0; i + 1 < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };

/** Date -> "booked" | "limited", from today on. Dates not listed are available. */
export async function publicStates(store, now = Date.now()) {
  const today = todayUK(now);
  const [held, booked] = await store.pipeline([['SMEMBERS', K.held], ['SMEMBERS', K.booked]]);
  const out = {};
  for (const d of held ?? []) if (isoDate(d) && d >= today) out[d] = 'limited';
  for (const d of booked ?? []) if (isoDate(d) && d >= today) out[d] = 'booked';
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Save an enquiry. With a date (tomorrow or later) it becomes a provisional hold, unless the date is booked: then nothing is saved
 *  and the answer is { ok: false, reason: 'booked' }. */
export async function recordEnquiry(store, details, { date = '', now = Date.now(), id = randomUUID() } = {}) {
  const day = isoDate(date);
  const hold = Boolean(day) && day > todayUK(now);
  if (hold && (await store.cmd('SISMEMBER', K.booked, day))) return { ok: false, reason: 'booked' };
  const status = hold ? 'provisional' : 'nodate';
  const cmds = [
    ['HSET', K.enq(id), 'status', status, 'date', hold ? day : '', 'created', String(now), 'json', JSON.stringify(details)],
    ['EXPIRE', K.enq(id), String(KEEP_SECONDS)],
    ['SADD', K.enqs, id],
  ];
  if (hold) cmds.push(['SADD', K.holds(day), id], ['SADD', K.held, day]);
  await store.pipeline(cmds);
  return { ok: true, id, held: hold };
}

async function load(store, id) {
  const h = pairs((await store.cmd('HGETALL', K.enq(id))) ?? []);
  return h.status ? h : null;
}
async function releaseHold(store, day, id) {
  await store.cmd('SREM', K.holds(day), id);
  if (Number(await store.cmd('SCARD', K.holds(day))) === 0) await store.cmd('SREM', K.held, day);
}

/** Accept or reject a request. Both are safe to repeat: a second accept or reject of the same request changes nothing. */
export async function decide(store, id, decision, now = Date.now()) {
  if (!isId(id) || !DECISIONS.includes(decision)) return { ok: false, reason: 'invalid' };
  const e = await load(store, id);
  if (!e) return { ok: false, reason: 'not_found' };
  const done = decision === 'accept' ? 'accepted' : e.status === 'nodate' || e.status === 'closed' ? 'closed' : 'rejected';
  if (e.status === done) return { ok: true, already: true };
  if (decision === 'accept') {
    if (e.status !== 'provisional' || !isoDate(e.date)) return { ok: false, reason: 'conflict' };
    await store.pipeline([['HSET', K.enq(id), 'status', 'accepted', 'decided', String(now)], ['SADD', K.booked, e.date]]);
    await releaseHold(store, e.date, id);
    return { ok: true, date: e.date, state: 'booked' };
  }
  if (e.status === 'accepted') return { ok: false, reason: 'conflict' };
  await store.cmd('HSET', K.enq(id), 'status', done, 'decided', String(now));
  if (e.status === 'provisional' && isoDate(e.date)) await releaseHold(store, e.date, id);
  return { ok: true, date: e.date || '' };
}

/** Lesley marks a date by hand: booked, or available again (this takes away "booked", and any holds still show as limited). */
export async function setMark(store, date, state, now = Date.now()) {
  const day = isoDate(date);
  if (!day || !MARKS.includes(state)) return { ok: false, reason: 'invalid' };
  if (day < todayUK(now)) return { ok: false, reason: 'past' };
  await store.cmd(state === 'booked' ? 'SADD' : 'SREM', K.booked, day);
  return { ok: true, date: day, state: (await publicStates(store, now))[day] ?? 'available' };
}

/** The open requests for Lesley: provisional holds by date, then enquiries without a date, newest first. Private: admin only. */
export async function openRequests(store, now = Date.now()) {
  const ids = ((await store.cmd('SMEMBERS', K.enqs)) ?? []).filter(isId);
  if (!ids.length) return [];
  const rows = await store.pipeline(ids.map((id) => ['HGETALL', K.enq(id)]));
  const booked = new Set((await store.cmd('SMEMBERS', K.booked)) ?? []);
  const gone = [];
  const out = [];
  ids.forEach((id, i) => {
    const h = pairs(rows[i] ?? []);
    if (!h.status) { gone.push(id); return; }
    if (h.status !== 'provisional' && h.status !== 'nodate') return;
    let details = {};
    try { details = JSON.parse(h.json ?? '{}'); } catch { /* unreadable details: still listed, so it can be dealt with */ }
    out.push({ id, status: h.status, date: h.date || '', created: Number(h.created) || 0, dateBooked: Boolean(h.date && booked.has(h.date)), details });
  });
  if (gone.length) await store.cmd('SREM', K.enqs, ...gone); // expired after 400 days
  const today = todayUK(now);
  return out.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'provisional' ? -1 : 1;
    if (a.status === 'provisional' && a.date !== b.date) return a.date < b.date ? -1 : 1;
    return b.created - a.created;
  }).map((r) => ({ ...r, past: Boolean(r.date && r.date < today) }));
}
