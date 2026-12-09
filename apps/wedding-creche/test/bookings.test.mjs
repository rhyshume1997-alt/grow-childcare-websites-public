// The booking system (Rhys, 9 Dec; docs/BOOKINGS.md), against an in-memory store. Dummy secrets only: nothing here is real.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../api/_lib/store.mjs';
import { publicStates, recordEnquiry, decide, setMark, openRequests, isoDate } from '../api/_lib/bookings.mjs';
import { signSession, readSession, csrfFor, sameSecret, COOKIE, LOGIN_LIMIT } from '../api/_lib/admin-auth.mjs';
import { handle as enquiry } from '../api/enquiry.mjs';
import { handle as availability } from '../api/availability.mjs';
import { handle as admin } from '../api/admin.mjs';

const NOW = Date.parse('2026-12-09T10:00:00Z');
const D1 = '2027-06-05';
const D2 = '2027-06-26';
const SECRET = 'test-session-secret-not-real-0123456789abcdef';
const PASSWORD = 'dummy-password-for-tests';
const PERSON = { name: 'Sam Example', email: 'sam@example.com', venue: 'A Test Venue' };

function fakeRes() {
  const headers = {};
  return {
    headers, statusCode: 0, body: '',
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    end(b) { this.body = b ?? ''; },
    get json() { return JSON.parse(this.body || '{}'); },
  };
}
const req = (method, { body, headers = {}, action, url } = {}) => ({
  method, body, url: url ?? (action ? `/api/admin?action=${action}` : '/api/enquiry'),
  headers: { host: 'wedding.example', origin: 'https://wedding.example', 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...headers },
});
const okTurnstile = async () => ({ ok: true, json: async () => ({ success: true }) });
const badTurnstile = async () => ({ ok: true, json: async () => ({ success: false }) });
const BOOKINGS_ENV = { WCS_BOOKINGS_LIVE: '1', WCS_TURNSTILE_SECRET_KEY: 'dummy-ts-secret', WCS_TURNSTILE_SITE_KEY: 'dummy-ts-site' };
const liveBookings = (store, extra = {}) => ({ on: true, checkReady: true, turnstileSecret: 'dummy-ts-secret', store, ...extra });
const enquiryBody = (extra = {}) => ({ name: 'Sam Example', email: 'sam@example.com', enquirer: 'couple', venue: 'A Test Venue', date: D1, 'cf-turnstile-response': 'tok', ...extra });

// ---------- The rules ----------
test('an enquiry holds its date as limited; accept makes it booked; reject frees it; repeats change nothing', async () => {
  const s = memoryStore();
  const a = await recordEnquiry(s, PERSON, { date: D1, now: NOW });
  const b = await recordEnquiry(s, PERSON, { date: D1, now: NOW });
  assert.equal(a.held, true);
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'limited' });
  assert.deepEqual(await decide(s, b.id, 'reject', NOW), { ok: true, date: D1 });
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'limited' }, 'still limited: another hold remains');
  assert.equal((await decide(s, a.id, 'accept', NOW)).state, 'booked');
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'booked' });
  assert.deepEqual(await decide(s, a.id, 'accept', NOW), { ok: true, already: true }, 'accepting twice is harmless');
  assert.deepEqual(await decide(s, b.id, 'reject', NOW), { ok: true, already: true });
  assert.equal((await decide(s, a.id, 'reject', NOW)).reason, 'conflict', 'an accepted booking is not undone by reject');

  const c = await recordEnquiry(s, PERSON, { date: D2, now: NOW });
  await decide(s, c.id, 'reject', NOW);
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'booked' }, 'the last hold gone: available again');
});

test('a booked date refuses new holds, whatever a stale page offered; Lesley can block and unblock by hand', async () => {
  const s = memoryStore();
  assert.equal((await setMark(s, D2, 'booked', NOW)).state, 'booked');
  assert.deepEqual(await recordEnquiry(s, PERSON, { date: D2, now: NOW }), { ok: false, reason: 'booked' });
  assert.equal(s.data.has('wcs:enqs'), false, 'nothing about the refused enquiry is kept');
  assert.equal((await setMark(s, D2, 'available', NOW)).state, 'available');
  assert.equal((await recordEnquiry(s, PERSON, { date: D2, now: NOW })).held, true);
  assert.equal((await setMark(s, D2, 'booked', NOW)).state, 'booked');
  assert.equal((await setMark(s, D2, 'available', NOW)).state, 'limited', 'unblocking shows the hold still waiting');
  for (const [d, st] of [['2027-02-30', 'booked'], ['05/06/2027', 'booked'], [D1, 'limited'], [D1, 'free'], ['2026-12-01', 'booked']]) assert.equal((await setMark(s, d, st, NOW)).ok, false, `${d} ${st}`);
});

test('dates: only real yyyy-mm-dd; past dates and today never hold; past dates drop out of the public view', async () => {
  for (const bad of ['2027-13-01', '2027-02-29', '27-06-05', '2027-06-05T00:00', ' ', null, 20270605]) assert.equal(isoDate(bad), '', String(bad));
  assert.equal(isoDate('2028-02-29'), '2028-02-29');
  const s = memoryStore();
  assert.equal((await recordEnquiry(s, PERSON, { date: '2026-12-09', now: NOW })).held, false, 'today');
  assert.equal((await recordEnquiry(s, PERSON, { date: '2026-11-01', now: NOW })).held, false, 'past');
  await s.cmd('SADD', 'wcs:booked', '2026-11-30');
  assert.deepEqual(await publicStates(s, NOW), {});
});

test('the open requests: provisional by date first, then enquiries without a date; decided ones drop off', async () => {
  const s = memoryStore();
  const late = await recordEnquiry(s, { name: 'B' }, { date: D2, now: NOW });
  const early = await recordEnquiry(s, { name: 'A' }, { date: D1, now: NOW });
  const none = await recordEnquiry(s, { name: 'C' }, { now: NOW });
  assert.deepEqual((await openRequests(s, NOW)).map((r) => [r.id, r.status]), [[early.id, 'provisional'], [late.id, 'provisional'], [none.id, 'nodate']]);
  await decide(s, early.id, 'accept', NOW);
  await decide(s, none.id, 'reject', NOW);
  assert.deepEqual((await openRequests(s, NOW)).map((r) => r.id), [late.id]);
});

// ---------- The public endpoint ----------
test('the public endpoint answers only date -> state, and nothing private', async () => {
  const s = memoryStore();
  await recordEnquiry(s, PERSON, { date: D1, now: NOW });
  const b = await recordEnquiry(s, PERSON, { date: D2, now: NOW });
  await decide(s, b.id, 'accept', NOW);
  const res = fakeRes();
  await availability(req('GET'), res, { env: { WCS_BOOKINGS_LIVE: '1' }, store: s, now: NOW });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json, { ok: true, dates: { [D1]: 'limited', [D2]: 'booked' } });
  for (const v of Object.values(res.json.dates)) assert.ok(['limited', 'booked'].includes(v));
  assert.doesNotMatch(res.body, /Sam|example\.com|Venue|[0-9a-f]{8}-[0-9a-f]{4}/, 'no names, emails, venues or ids');
});

test('the public endpoint is off without the switch or the store, and says so when the store is unreachable', async () => {
  for (const [env, store] of [[{}, memoryStore()], [{ WCS_BOOKINGS_LIVE: '1' }, null], [{ WCS_BOOKINGS_LIVE: '1' }, memoryStore({ fail: true })]]) {
    const res = fakeRes();
    await availability(req('GET'), res, { env, store, now: NOW });
    assert.equal(res.statusCode, 503);
    assert.equal(res.json.ok, false);
  }
  const res = fakeRes();
  await availability(req('POST'), res, { env: { WCS_BOOKINGS_LIVE: '1' }, store: memoryStore() });
  assert.equal(res.statusCode, 405);
});

// ---------- The enquiry handler with the booking system on ----------
test('enquiry: with the booking system on, a missing Turnstile key refuses everything with a clear reason', async () => {
  for (const env of [{ WCS_BOOKINGS_LIVE: '1' }, { WCS_BOOKINGS_LIVE: '1', WCS_TURNSTILE_SECRET_KEY: 'x' }, { WCS_BOOKINGS_LIVE: '1', WCS_TURNSTILE_SITE_KEY: 'x' }]) {
    const res = fakeRes();
    await enquiry(req('POST', { body: enquiryBody() }), res, { env, fetchImpl: okTurnstile, now: NOW });
    assert.equal(res.statusCode, 503);
    assert.equal(res.json.reason, 'no_check');
    assert.match(res.json.message, /spam check/);
  }
});

test('enquiry: Turnstile is checked BEFORE any hold; a failed or missing check holds nothing', async () => {
  for (const [fetchImpl, body] of [[badTurnstile, enquiryBody()], [okTurnstile, enquiryBody({ 'cf-turnstile-response': '' })]]) {
    const s = memoryStore();
    const res = fakeRes();
    await enquiry(req('POST', { body }), res, { env: BOOKINGS_ENV, bookings: liveBookings(s), fetchImpl, now: NOW });
    assert.equal(res.statusCode, 403);
    assert.equal(res.json.reason, 'challenge');
    assert.equal(s.data.size, 0, 'nothing stored');
  }
});

test('enquiry: a good enquiry is kept for Lesley and holds its date; a booked date is refused; the honeypot holds nothing', async () => {
  const s = memoryStore();
  let res = fakeRes();
  await enquiry(req('POST', { body: enquiryBody() }), res, { env: BOOKINGS_ENV, bookings: liveBookings(s), fetchImpl: okTurnstile, now: NOW });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json, { ok: true, label: 'Lesley', acknowledged: false, held: true });
  const [r] = await openRequests(s, NOW);
  assert.equal(r.details.name, 'Sam Example');
  assert.equal(r.details.enquirer, 'Getting married');
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'limited' });

  await setMark(s, D2, 'booked', NOW);
  res = fakeRes();
  await enquiry(req('POST', { body: enquiryBody({ date: D2 }) }), res, { env: BOOKINGS_ENV, bookings: liveBookings(s), fetchImpl: okTurnstile, now: NOW });
  assert.equal(res.statusCode, 409);
  assert.equal(res.json.reason, 'date_booked');
  assert.ok(res.json.errors.date);

  const before = (await openRequests(s, NOW)).length;
  res = fakeRes();
  await enquiry(req('POST', { body: enquiryBody({ company_website: 'spam' }), headers: { 'x-forwarded-for': '198.51.100.1' } }), res, { env: BOOKINGS_ENV, bookings: liveBookings(s), fetchImpl: okTurnstile, now: NOW });
  assert.equal(res.json.ok, true);
  assert.equal((await openRequests(s, NOW)).length, before);
});

test('enquiry: with email off and the store unreachable it is refused (so nothing is lost), and says why', async () => {
  for (const store of [memoryStore({ fail: true }), null]) {
    const res = fakeRes();
    await enquiry(req('POST', { body: enquiryBody(), headers: { 'x-forwarded-for': `192.0.2.${store ? 1 : 2}` } }), res, { env: BOOKINGS_ENV, bookings: liveBookings(store), fetchImpl: okTurnstile, now: NOW });
    assert.equal(res.statusCode, 503);
    assert.equal(res.json.reason, 'store_down');
  }
});

test('enquiry: with everything off it is still "not live" (the preview stays simulated)', async () => {
  const res = fakeRes();
  await enquiry(req('POST', { body: enquiryBody() }), res, { env: {}, now: NOW });
  assert.equal(res.statusCode, 503);
  assert.equal(res.json.reason, 'not_live');
});

// ---------- Admin: sign-in, session, CSRF ----------
const adminSettings = (store = memoryStore()) => ({ password: PASSWORD, secret: SECRET, store, origins: [] });
const signedIn = (now = NOW) => { const token = signSession(SECRET, now); return { cookie: `${COOKIE}=${token}`, csrf: csrfFor(SECRET, readSession(SECRET, token, now)) }; };

test('admin: not set up says so, and nothing else answers', async () => {
  let res = fakeRes();
  await admin(req('GET', { action: 'session' }), res, { env: {}, now: NOW });
  assert.deepEqual(res.json, { setup: false, signedIn: false });
  res = fakeRes();
  await admin(req('GET', { action: 'requests' }), res, { env: { WCS_BOOKINGS_LIVE: '1' }, now: NOW });
  assert.equal(res.statusCode, 503);
  assert.equal(res.json.reason, 'not_set_up');
});

test('admin: the password is checked in constant time, never echoed, and a good one sets a strict 12-hour cookie', async () => {
  assert.equal(sameSecret('a', 'a'), true);
  assert.equal(sameSecret('a', 'ab'), false);
  const settings = adminSettings();
  let res = fakeRes();
  await admin(req('POST', { action: 'login', body: { password: 'wrong' } }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 401);
  assert.equal(res.headers['set-cookie'], undefined);
  res = fakeRes();
  await admin(req('POST', { action: 'login', body: { password: PASSWORD }, headers: { 'x-forwarded-for': '198.51.100.7' } }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 200);
  assert.doesNotMatch(res.body, new RegExp(PASSWORD));
  const c = res.headers['set-cookie'];
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=43200', 'Path=/api/admin']) assert.ok(c.includes(part), part);
  assert.match(res.json.csrf, /^[\w-]{20,}$/);
  assert.equal(res.headers['cache-control'], 'no-store, max-age=0');
  assert.match(res.headers['x-robots-tag'], /noindex/);
});

test(`admin: ${LOGIN_LIMIT} sign-in attempts per address in 15 minutes, then refused (even with the right password)`, async () => {
  const settings = adminSettings();
  const ip = { 'x-forwarded-for': '203.0.113.50' };
  for (let i = 0; i < LOGIN_LIMIT; i++) {
    const res = fakeRes();
    await admin(req('POST', { action: 'login', body: { password: 'nope' }, headers: ip }), res, { settings, now: NOW });
    assert.equal(res.statusCode, 401, `try ${i + 1}`);
  }
  let res = fakeRes();
  await admin(req('POST', { action: 'login', body: { password: PASSWORD }, headers: ip }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 429);
  res = fakeRes();
  await admin(req('POST', { action: 'login', body: { password: PASSWORD }, headers: { 'x-forwarded-for': '203.0.113.51' } }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 200, 'another address is unaffected');
  assert.ok(![...settings.store.data.keys()].some((k) => k.includes('203.0.113')), 'no raw IP address is kept');
});

test('admin: tampered, expired or missing sessions are signed out; POSTs need the CSRF token and this site’s Origin', async () => {
  const s = memoryStore();
  const settings = adminSettings(s);
  const { id } = await recordEnquiry(s, PERSON, { date: D1, now: NOW });
  const { cookie, csrf } = signedIn();
  const tampered = cookie.replace(/.$/, (ch) => (ch === 'A' ? 'B' : 'A'));
  const expired = signedIn(NOW - 13 * 60 * 60 * 1000).cookie;
  for (const c of [undefined, tampered, expired, `${COOKIE}=garbage`]) {
    const res = fakeRes();
    await admin(req('GET', { action: 'requests', headers: c ? { cookie: c } : {} }), res, { settings, now: NOW });
    assert.equal(res.statusCode, 401, String(c));
    assert.doesNotMatch(res.body, /Sam|example\.com/);
  }
  const body = { id, decision: 'accept' };
  for (const [headers, want] of [[{ cookie }, 'csrf'], [{ cookie, 'x-csrf-token': 'wrong' }, 'csrf'], [{ cookie, 'x-csrf-token': csrf, origin: 'https://evil.example' }, 'origin'], [{ cookie, 'x-csrf-token': csrf, origin: '' }, 'origin']]) {
    const res = fakeRes();
    await admin(req('POST', { action: 'decide', body, headers }), res, { settings, now: NOW });
    assert.equal(res.json.reason, want, JSON.stringify(headers));
  }
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'limited' }, 'nothing changed');
  const res = fakeRes();
  await admin(req('POST', { action: 'decide', body, headers: { cookie, 'x-csrf-token': csrf } }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(await publicStates(s, NOW), { [D1]: 'booked' });
});

test('admin: signed in, Lesley sees the details, accepts, rejects, blocks and unblocks; bad input is refused', async () => {
  const s = memoryStore();
  const settings = adminSettings(s);
  const { id } = await recordEnquiry(s, PERSON, { date: D2, now: NOW });
  const { cookie, csrf } = signedIn();
  const go = async (method, action, body) => { const res = fakeRes(); await admin(req(method, { action, body, headers: { cookie, 'x-csrf-token': csrf } }), res, { settings, now: NOW }); return res; };
  let res = await go('GET', 'session');
  assert.deepEqual(res.json, { setup: true, signedIn: true, csrf });
  res = await go('GET', 'requests');
  assert.equal(res.json.requests[0].details.email, 'sam@example.com');
  assert.equal(res.headers['cache-control'], 'no-store, max-age=0');
  assert.equal((await go('POST', 'decide', { id, decision: 'reject' })).json.ok, true);
  assert.deepEqual((await go('GET', 'calendar')).json.dates, {});
  assert.equal((await go('POST', 'mark', { date: D1, state: 'booked' })).json.state, 'booked');
  assert.deepEqual((await go('GET', 'calendar')).json.dates, { [D1]: 'booked' });
  assert.equal((await go('POST', 'mark', { date: D1, state: 'available' })).json.state, 'available');
  for (const [action, body] of [['mark', { date: '2027-6-5', state: 'booked' }], ['mark', { date: D1, state: 'limited' }], ['decide', { id: 'not-an-id', decision: 'accept' }], ['decide', { id, decision: 'maybe' }]]) {
    res = await go('POST', action, body);
    assert.ok(res.statusCode >= 400 && res.statusCode < 500, `${action} ${JSON.stringify(body)}`);
  }
  assert.equal((await go('POST', 'logout', {})).headers['set-cookie'].includes('Max-Age=0'), true);
});

test('admin: an unreachable store is a clear 503, never a crash or a leak', async () => {
  const settings = adminSettings(memoryStore({ fail: true }));
  const { cookie } = signedIn();
  const res = fakeRes();
  await admin(req('GET', { action: 'requests', headers: { cookie } }), res, { settings, now: NOW });
  assert.equal(res.statusCode, 503);
  assert.equal(res.json.reason, 'store_down');
});
