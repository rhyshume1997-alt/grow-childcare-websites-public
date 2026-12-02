// The live enquiry handler (api/enquiry.mjs), tested with a fake Resend: nothing here touches the network or sends an email.
// Every address and name below is fictional. Run with: node --test apps/wedding-creche/test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, readSettings, buildEmails, routeOf } from '../api/enquiry.mjs';

const ROUTES = { 'wedding-director': 'director@example.test', 'wedding-general': 'office@example.test' };
const ENV = { WEDDING_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', WEDDING_ENQUIRY_FROM: 'WCS <enquiries@example.test>', WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES) };
const goodBody = { name: 'Test Couple', email: 'couple@example.test', enquirer: 'couple', date: '2027-06-12', venue: 'A Venue, Sometown', guest_count: '6-10', bands: ['3-5', '6-8'], moments: ['ceremony', 'breakfast'], services: ['starter', 'teepee'], message: 'Can you help on the day?' };

function call(body, { env = ENV, method = 'POST', headers = {}, fetchImpl, now = 1_000_000, ip = '1.1.1.1' } = {}) {
  const sent = [];
  const fakeFetch = fetchImpl ?? (async (url, init) => { sent.push({ url, init, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; });
  const req = { method, headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip, ...headers }, body };
  const out = { status: 0, headers: {}, json: null };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
  return handle(req, res, { env, fetchImpl: fakeFetch, now }).then(() => ({ ...out, sent }));
}

test('it is off unless every setting is present: nothing is sent and the answer is "not live"', async () => {
  for (const drop of ['WEDDING_ENQUIRY_LIVE', 'RESEND_API_KEY', 'WEDDING_ENQUIRY_FROM', 'WEDDING_ENQUIRY_ROUTES_JSON']) {
    const env = { ...ENV }; delete env[drop];
    const r = await call(goodBody, { env });
    assert.equal(r.status, 503, drop); assert.equal(r.json.reason, 'not_live'); assert.equal(r.sent.length, 0);
  }
  assert.equal(readSettings({ ...ENV, WEDDING_ENQUIRY_LIVE: 'true' }).live, false, 'only "1" switches it on');
  assert.equal(readSettings({ ...ENV, WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'wedding-director': 'not an address' }) }).live, false);
  assert.equal(readSettings({ ...ENV, WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'wedding-general': 'office@example.test' }) }).live, false, "Lesley's route is required");
  assert.equal(readSettings({ ...ENV, WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify({ ...ROUTES, payments: 'x@example.test' }) }).live, false, 'no unknown routes');
  for (const bad of ['{"constructor":"a@example.test","wedding-director":"d@example.test"}', '{"__proto__":"a@example.test","wedding-director":"d@example.test"}', '{"toString":"a@example.test","wedding-director":"d@example.test"}', '[]', 'not json']) assert.equal(readSettings({ ...ENV, WEDDING_ENQUIRY_ROUTES_JSON: bad }).live, false, bad);
});

test('a couple’s enquiry emails Lesley only (Reply-To is the couple), with the date, the services and the parts of the day; no automatic reply unless WEDDING_ENQUIRY_ACK=1', async () => {
  const r = await call(goodBody);
  assert.equal(r.status, 200); assert.equal(r.json.acknowledged, false); assert.equal(r.sent.length, 1);
  const mail = r.sent[0].body;
  assert.deepEqual(mail.to, ['director@example.test']); assert.equal(mail.reply_to, 'couple@example.test'); assert.equal(mail.from, ENV.WEDDING_ENQUIRY_FROM);
  assert.equal(mail.subject, 'Wedding childcare enquiry for Saturday 12 June 2027 (website)');
  for (const line of ['Date: Saturday 12 June 2027', 'Services of interest: Starter package, Teepee hire', 'Parts of the day: Ceremony, Wedding breakfast', 'Rough ages: 3 to 5, 6 to 8', 'Roughly how many children: 6 to 10', 'Venue: A Venue, Sometown', 'Can you help on the day?', 'This is an enquiry, not a booking. No date has been reserved and nothing has been paid.']) assert.ok(mail.text.includes(line), line);
  assert.equal(r.sent[0].url, 'https://api.resend.com/emails'); assert.equal(r.sent[0].init.headers.Authorization, 'Bearer test-key'); assert.ok(r.sent[0].init.headers['Idempotency-Key']);
  assert.equal(r.json.label, 'Lesley (wedding and event bookings)'); assert.doesNotMatch(JSON.stringify(r.json), /@/, 'the answer never contains an address');
});

test('with WEDDING_ENQUIRY_ACK=1 the enquirer also gets one short email, with no name, no message and no copy of their answers', async () => {
  const r = await call(goodBody, { env: { ...ENV, WEDDING_ENQUIRY_ACK: '1' }, ip: '6.6.6.6' });
  assert.equal(r.status, 200); assert.equal(r.json.acknowledged, true); assert.equal(r.sent.length, 2);
  const auto = r.sent[1].body;
  assert.deepEqual(auto.to, ['couple@example.test']); assert.equal(auto.reply_to, 'director@example.test');
  assert.match(auto.text, /not a booking confirmation/); assert.match(auto.text, /nothing to pay/i);
  assert.doesNotMatch(auto.subject + auto.text, /Test Couple|Test|Can you help|Sometown|Teepee|June/, 'nothing the visitor typed is echoed back');
});

test('the route is worked out on the server: weddings and events go to Lesley, general questions to the office, whatever the browser asks for', async () => {
  const cases = [
    [{ enquirer: 'couple' }, 'director@example.test'], [{ enquirer: 'guest' }, 'director@example.test'], [{ enquirer: 'family' }, 'director@example.test'],
    [{ enquirer: 'planner' }, 'director@example.test'], [{ enquirer: 'venue', date: '2027-06-12' }, 'director@example.test'],
    [{ enquirer: 'venue', date: '' }, 'office@example.test'], [{ enquirer: 'venue', date: '2027-06-12', date_unknown: 'on' }, 'office@example.test'],
    [{ enquirer: 'other' }, 'office@example.test'], [{ enquirer: '' }, 'office@example.test'],
    [{ enquirer: 'constructor' }, 'office@example.test'], [{ enquirer: '__proto__' }, 'office@example.test'], [{ enquirer: 'toString' }, 'office@example.test'],
    [{ enquirer: 'other', route: 'wedding-director' }, 'office@example.test'],
  ];
  let i = 0;
  for (const [extra, to] of cases) {
    const r = await call({ ...goodBody, date: '', ...extra }, { ip: `2.2.2.${i++}` });
    assert.equal(r.status, 200, JSON.stringify(extra)); assert.deepEqual(r.sent[0].body.to, [to], JSON.stringify(extra));
  }
  // Without an office mailbox, general questions go to Lesley rather than nowhere.
  const lesleyOnly = readSettings({ ...ENV, WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'wedding-director': 'director@example.test' }) });
  assert.equal(routeOf(lesleyOnly, { enquirer: 'other' }), 'wedding-director');
});

test('checks come first: bad name, email or date, a long message and sensitive fields are refused with nothing sent', async () => {
  for (const body of [{ ...goodBody, name: 'A' }, { ...goodBody, email: 'nope' }, { ...goodBody, date: '2027-02-30' }, { ...goodBody, date: 'next June' }, { ...goodBody, message: 'x'.repeat(2001) }, { ...goodBody, medical: 'yes' }, { ...goodBody, allergies: 'nuts' }]) {
    const r = await call(body, { ip: '7.7.7.7' });
    assert.equal(r.status, 422); assert.equal(r.json.reason, 'invalid'); assert.ok(Object.keys(r.json.errors).length); assert.equal(r.sent.length, 0);
  }
});

test('a bot that fills the hidden field sees success, and nothing is sent', async () => {
  const r = await call({ ...goodBody, company_website: 'spam' });
  assert.equal(r.status, 200); assert.equal(r.sent.length, 0);
});

test('only the site itself can post: a wrong or missing origin, a non-JSON body, a GET and a huge body are refused', async () => {
  assert.equal((await call(goodBody, { headers: { origin: 'https://evil.example.test' } })).status, 403);
  assert.equal((await call(goodBody, { headers: { origin: '' } })).status, 403);
  assert.equal((await call(goodBody, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await call(goodBody, { method: 'GET' })).status, 405);
  assert.equal((await call({ ...goodBody, message: 'x'.repeat(13000) })).status, 400);
  const allowed = await call(goodBody, { env: { ...ENV, WEDDING_ENQUIRY_ORIGINS: 'https://other.example.test' }, headers: { origin: 'https://other.example.test' }, ip: '5.5.5.5' });
  assert.equal(allowed.status, 200, 'an extra origin can be allowed by setting');
});

test('more than five enquiries from one address in ten minutes are slowed down; a different address is fine', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + i });
  assert.equal(last.status, 429); assert.equal(last.sent.length, 0);
  assert.equal((await call(goodBody, { ip: '8.8.8.8', now: 5_000_100 })).status, 200);
  assert.equal((await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + 11 * 60 * 1000 })).status, 200, 'the window passes');
});

test('if Resend refuses the email to Lesley, the visitor is told it was not sent; if only the "we have it" email fails, the enquiry still counts', async () => {
  const refuse = await call(goodBody, { ip: '3.3.3.3', fetchImpl: async () => ({ ok: false, status: 422 }) });
  assert.equal(refuse.status, 502); assert.equal(refuse.json.reason, 'send_failed');
  const timeout = await call(goodBody, { ip: '3.3.3.4', fetchImpl: async () => { throw new Error('network'); } });
  assert.equal(timeout.status, 502);
  let n = 0;
  const second = await call(goodBody, { ip: '3.3.3.5', env: { ...ENV, WEDDING_ENQUIRY_ACK: '1' }, fetchImpl: async () => { n++; return n === 1 ? { ok: true, status: 200 } : { ok: false, status: 500 }; } });
  assert.equal(second.status, 200); assert.equal(second.json.ok, true); assert.equal(second.json.acknowledged, false);
});

test('emails cannot be hijacked or padded: line breaks never reach a header, unknown answers are dropped, and nothing is logged', async () => {
  const logged = [];
  const orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(' '));
  try {
    const r = await call({ ...goodBody, name: 'Test\r\nBcc: evil@example.test', date: '2027-06-12\r\nBcc: evil@example.test', services: ['starter', 'free-gift', '<script>'], moments: 'speeches', bands: 'nonsense' }, { ip: '4.4.4.4' });
    assert.equal(r.status, 422, 'a date with a line break in it is not a date');
    const ok = await call({ ...goodBody, name: 'Test\r\nBcc: evil@example.test', services: ['starter', 'free-gift', '<script>'], moments: 'speeches', bands: 'nonsense' }, { ip: '4.4.4.5' });
    assert.equal(ok.status, 200);
    const mail = ok.sent[0].body;
    assert.doesNotMatch(mail.subject, /[\r\n]/); assert.doesNotMatch(JSON.stringify(mail.to) + mail.reply_to, /evil/);
    assert.match(mail.text, /Services of interest: Starter package\n/); assert.match(mail.text, /Parts of the day: Speeches/); assert.doesNotMatch(mail.text, /free-gift|script|nonsense|Rough ages/);
    assert.match(mail.text, /Name: Test Bcc: evil@example.test/, 'kept as plain text in the body, on one line');
  } finally { Object.assign(console, orig); }
  assert.deepEqual(logged, [], 'the handler logs nothing');
  const { notify } = buildEmails(readSettings(ENV), 'wedding-general', { name: 'A\nB', email: 'a@example.test', message: '', date_unknown: 'on', date_rough: 'summer 2027' });
  assert.match(notify.text, /Name: A B/); assert.match(notify.text, /No message was added/); assert.match(notify.text, /Date: Not fixed yet \(roughly summer 2027\)/);
  assert.equal(notify.subject, 'General enquiry (website)');
});
