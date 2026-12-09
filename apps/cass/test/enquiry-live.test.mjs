// The live enquiry handler (api/enquiry.mjs), tested with a fake Resend: nothing here touches the network or sends an email.
// Every address and name below is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, readSettings, buildEmails } from '../api/enquiry.mjs';

const ROUTES = { 'cass-general': 'general@example.test', riverside: 'riverside@example.test', giffnock: 'giffnock@example.test' };
// A live setup always has both Turnstile settings (dummy values: Cloudflare's published always-pass test secret and an invented site key). The default fake passes the check.
const ENV = { CASS_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', CASS_ENQUIRY_FROM: 'CASS <enquiries@example.test>', CASS_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES), CASS_TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA', CASS_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' };
const bareBody = { name: 'Test Parent', email: 'parent@example.test', route: 'riverside', message: 'Do you have space in January?' };
const goodBody = { ...bareBody, 'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX' };

// Wraps a fake Resend so the Turnstile check passes first (the answer a real Cloudflare gives for a good token).
const passCheck = (inner) => async (url, init) => (String(url).includes('siteverify') ? { ok: true, status: 200, json: async () => ({ success: true }) } : inner(url, init));

function call(body, { env = ENV, method = 'POST', headers = {}, fetchImpl, now = 1_000_000, ip = '1.1.1.1' } = {}) {
  const sent = [];
  const fakeFetch = fetchImpl ?? (async (url, init) => { if (String(url).includes('siteverify')) return { ok: true, status: 200, json: async () => ({ success: true }) }; sent.push({ url, init, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; });
  const req = { method, headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip, ...headers }, body };
  const out = { status: 0, headers: {}, json: null };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
  return handle(req, res, { env, fetchImpl: fakeFetch, now }).then(() => ({ ...out, sent }));
}

test('it is off unless every setting is present: nothing is sent and the answer is "not live"', async () => {
  for (const drop of ['CASS_ENQUIRY_LIVE', 'RESEND_API_KEY', 'CASS_ENQUIRY_FROM', 'CASS_ENQUIRY_ROUTES_JSON']) {
    const env = { ...ENV }; delete env[drop];
    const r = await call(goodBody, { env });
    assert.equal(r.status, 503, drop); assert.equal(r.json.reason, 'not_live'); assert.equal(r.sent.length, 0);
  }
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_LIVE: 'true' }).live, false, 'only "1" switches it on');
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'cass-general': 'not an address' }) }).live, false);
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_ROUTES_JSON: JSON.stringify({ ...ROUTES, recruitment: 'hr@example.test' }) }).live, false, 'there is no recruitment route');
  for (const bad of ['{"constructor":"a@example.test","cass-general":"g@example.test"}', '{"toString":"a@example.test","cass-general":"g@example.test"}', '{"riverside":"r@example.test"}', '[]']) assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_ROUTES_JSON: bad }).live, false, bad);
});

test('a good enquiry emails the team only (Reply-To is the parent); the parent gets no automatic email unless CASS_ENQUIRY_ACK=1', async () => {
  const r = await call(goodBody);
  assert.equal(r.status, 200); assert.equal(r.json.acknowledged, false); assert.equal(r.sent.length, 1);
  assert.deepEqual(r.sent[0].body.to, ['riverside@example.test']); assert.equal(r.sent[0].body.reply_to, 'parent@example.test');
  assert.match(r.sent[0].body.text, /Do you have space in January\?/); assert.match(r.sent[0].body.subject, /Riverside/);
});

test('with CASS_ENQUIRY_ACK=1 the parent also gets one short email, with no name and no copy of the message in it', async () => {
  const r = await call(goodBody, { env: { ...ENV, CASS_ENQUIRY_ACK: '1' }, ip: '6.6.6.6' });
  assert.equal(r.status, 200); assert.equal(r.json.ok, true); assert.equal(r.json.acknowledged, true);
  assert.equal(r.sent.length, 2);
  for (const s of r.sent) { assert.equal(s.url, 'https://api.resend.com/emails'); assert.equal(s.init.headers.Authorization, 'Bearer test-key'); assert.ok(s.init.headers['Idempotency-Key']); assert.equal(s.body.from, ENV.CASS_ENQUIRY_FROM); }
  const [team, parent] = r.sent.map((s) => s.body);
  assert.deepEqual(team.to, ['riverside@example.test']); assert.equal(team.reply_to, 'parent@example.test');
  assert.match(team.text, /Do you have space in January\?/); assert.match(team.subject, /Riverside/);
  assert.deepEqual(parent.to, ['parent@example.test']); assert.equal(parent.reply_to, 'riverside@example.test');
  assert.match(parent.text, /not a booking confirmation/); assert.doesNotMatch(parent.text, /Do you have space|Test Parent/, 'neither the message nor the name is echoed back');
});

test('an unknown or missing service goes to general enquiries, and a service with no mailbox set falls back to general too', async () => {
  for (const route of ['nonsense', '', undefined, 'holiday-club', 'recruitment', 'constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    const r = await call({ ...goodBody, route }, { ip: `2.2.${String(route).length}.${String(route).length}` });
    assert.equal(r.status, 200, String(route));
    assert.deepEqual(r.sent[0].body.to, ['general@example.test'], String(route));
  }
});

test('checks come first: bad name or email, a long message and sensitive fields are refused with nothing sent', async () => {
  for (const body of [{ ...goodBody, name: 'A' }, { ...goodBody, email: 'nope' }, { ...goodBody, message: 'x'.repeat(2001) }, { ...goodBody, medical: 'yes' }]) {
    const r = await call(body);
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
  assert.equal((await call({ ...goodBody, message: 'x'.repeat(9000) })).status, 400);
  const allowed = await call(goodBody, { env: { ...ENV, CASS_ENQUIRY_ORIGINS: 'https://other.example.test' }, headers: { origin: 'https://other.example.test' } });
  assert.equal(allowed.status, 200, 'an extra origin can be allowed by setting');
});

test('more than five enquiries from one address in ten minutes are slowed down; a different address is fine', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + i });
  assert.equal(last.status, 429); assert.equal(last.sent.length, 0);
  assert.equal((await call(goodBody, { ip: '8.8.8.8', now: 5_000_100 })).status, 200);
  assert.equal((await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + 11 * 60 * 1000 })).status, 200, 'the window passes');
});

test('if Resend refuses the team email, the parent is told it was not sent; if only the "we have it" email fails, the enquiry still counts', async () => {
  const refuse = await call(goodBody, { ip: '3.3.3.3', fetchImpl: passCheck(async () => ({ ok: false, status: 422 })) });
  assert.equal(refuse.status, 502); assert.equal(refuse.json.reason, 'send_failed');
  const timeout = await call(goodBody, { ip: '3.3.3.4', fetchImpl: passCheck(async () => { throw new Error('network'); }) });
  assert.equal(timeout.status, 502);
  let n = 0;
  const second = await call(goodBody, { ip: '3.3.3.5', env: { ...ENV, CASS_ENQUIRY_ACK: '1' }, fetchImpl: passCheck(async () => { n++; return n === 1 ? { ok: true, status: 200 } : { ok: false, status: 500 }; }) });
  assert.equal(second.status, 200); assert.equal(second.json.ok, true);
});

test('emails cannot be hijacked: line breaks in the name never reach a header, and the answer never contains an address', async () => {
  const r = await call({ ...goodBody, name: 'Test\r\nBcc: evil@example.test', email: 'parent@example.test' }, { ip: '4.4.4.4' });
  assert.equal(r.status, 200);
  for (const s of r.sent) { assert.doesNotMatch(s.body.subject, /[\r\n]/); assert.doesNotMatch(JSON.stringify(s.body.to) + s.body.reply_to, /evil/); }
  assert.doesNotMatch(JSON.stringify(r.json), /@/);
  const { notify } = buildEmails(readSettings(ENV), 'riverside', { name: 'A\nB', email: 'a@example.test', message: '' });
  assert.match(notify.text, /Name: A B/); assert.match(notify.text, /No message was added/);
});


// Cloudflare Turnstile. Only Cloudflare's published test keys are used (they are public): a secret ending ...1x...AA always passes, 2x...AA always fails.
// The mocked fetch answers like Cloudflare's siteverify does; nothing here reaches the network.
const PASS_SECRET = '1x0000000000000000000000000000000AA';
const FAIL_SECRET = '2x0000000000000000000000000000000AA';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
function fakeCloudflare({ down = false, notJson = false, status = 200 } = {}) {
  const calls = []; const mails = [];
  const fetchImpl = async (url, init) => {
    if (url === SITEVERIFY) {
      calls.push({ url, body: String(init.body), method: init.method, hasSignal: Boolean(init.signal) });
      if (down) throw new Error('network');
      const params = new URLSearchParams(String(init.body));
      return { ok: status === 200, status, json: async () => { if (notJson) throw new Error('not json'); return { success: params.get('secret') === PASS_SECRET && Boolean(params.get('response')) }; } };
    }
    mails.push(JSON.parse(init.body));
    return { ok: true, status: 200 };
  };
  return { fetchImpl, calls, mails };
}
const withToken = (token = 'XXXX.DUMMY.TOKEN.XXXX') => ({ ...goodBody, 'cf-turnstile-response': token });
const ENV_T = (secret) => ({ ...ENV, CASS_TURNSTILE_SECRET_KEY: secret });

test('turnstile pass: the token is checked with Cloudflare (secret and response only, no visitor address), then the email is sent', async () => {
  const cf = fakeCloudflare();
  const r = await call(withToken(), { env: ENV_T(PASS_SECRET), fetchImpl: cf.fetchImpl, ip: '7.7.7.1' });
  assert.equal(r.status, 200); assert.equal(cf.calls.length, 1); assert.equal(cf.mails.length, 1);
  const c = cf.calls[0];
  assert.equal(c.method, 'POST'); assert.ok(c.hasSignal, 'a timeout is set');
  const sent = new URLSearchParams(c.body);
  assert.deepEqual([...sent.keys()].sort(), ['response', 'secret'], 'no remoteip, nothing else');
  assert.equal(sent.get('response'), 'XXXX.DUMMY.TOKEN.XXXX');
  assert.doesNotMatch(JSON.stringify(cf.mails[0]), /XXXX\.DUMMY|cf-turnstile|1x0000/, 'the token and the secret are never in an email');
  assert.doesNotMatch(JSON.stringify(r.json), /XXXX|1x0000|success/, 'nor in the answer');
});

test('turnstile fail, missing token, and a Cloudflare that is down or unreadable: 403 "verify", and no email is sent (fails closed)', async () => {
  const cases = [
    ['wrong secret/answer: Cloudflare says no', withToken(), ENV_T(FAIL_SECRET), fakeCloudflare()],
    ['no token', bareBody, ENV_T(PASS_SECRET), fakeCloudflare()],
    ['empty token', withToken(''), ENV_T(PASS_SECRET), fakeCloudflare()],
    ['token that is not a string', { ...goodBody, 'cf-turnstile-response': { a: 1 } }, ENV_T(PASS_SECRET), fakeCloudflare()],
    ['an enormous token', withToken('x'.repeat(3000)), ENV_T(PASS_SECRET), fakeCloudflare()],
    ['Cloudflare unreachable', withToken(), ENV_T(PASS_SECRET), fakeCloudflare({ down: true })],
    ['Cloudflare answers with an error', withToken(), ENV_T(PASS_SECRET), fakeCloudflare({ status: 500 })],
    ['Cloudflare answers with something unreadable', withToken(), ENV_T(PASS_SECRET), fakeCloudflare({ notJson: true })],
  ];
  let i = 0;
  for (const [name, body, env, cf] of cases) {
    const r = await call(body, { env, fetchImpl: cf.fetchImpl, ip: `7.7.8.${++i}` });
    assert.equal(r.status, 403, name); assert.deepEqual(r.json, { ok: false, reason: 'verify' }, name); assert.equal(cf.mails.length, 0, `${name}: nothing sent`);
  }
});

test('fail closed: with the live switch on, a missing Turnstile secret or site key means nothing is sent and the answer says why', async () => {
  const cf = fakeCloudflare();
  let i = 0;
  for (const drop of [['CASS_TURNSTILE_SECRET_KEY'], ['CASS_TURNSTILE_SITE_KEY'], ['CASS_TURNSTILE_SECRET_KEY', 'CASS_TURNSTILE_SITE_KEY']]) {
    const env = { ...ENV }; for (const k of drop) delete env[k];
    for (const body of [goodBody, bareBody]) {
      const r = await call(body, { env, fetchImpl: cf.fetchImpl, ip: `7.7.9.${++i}` });
      assert.equal(r.status, 503, drop.join('+')); assert.deepEqual(r.json, { ok: false, reason: 'turnstile_not_configured' }, drop.join('+'));
    }
    assert.equal(readSettings(env).live, false); assert.equal(readSettings(env).why, 'no_turnstile');
    const empty = { ...env, CASS_TURNSTILE_SECRET_KEY: env.CASS_TURNSTILE_SECRET_KEY ?? '', CASS_TURNSTILE_SITE_KEY: env.CASS_TURNSTILE_SITE_KEY ?? '' };
    assert.equal(readSettings(empty).live, false, 'an empty value counts as missing');
  }
  assert.equal(cf.calls.length, 0, 'Cloudflare is not asked'); assert.equal(cf.mails.length, 0, 'no email is sent');
  assert.equal(readSettings(ENV).live, true, 'with both set it is live');
  const off = { ...ENV, CASS_ENQUIRY_LIVE: '0' }; delete off.CASS_TURNSTILE_SECRET_KEY;
  assert.equal((await call(goodBody, { env: off, ip: '7.7.9.99' })).json.reason, 'not_live', 'switched off stays "not live"');
});

test('the honeypot, the origin check, validation and the rate limit still come first and cost no Cloudflare call', async () => {
  const cf = fakeCloudflare();
  const env = ENV_T(PASS_SECRET);
  assert.equal((await call({ ...withToken(), company_website: 'spam' }, { env, fetchImpl: cf.fetchImpl, ip: '7.7.10.1' })).status, 200);
  assert.equal((await call(withToken(), { env, fetchImpl: cf.fetchImpl, ip: '7.7.10.2', headers: { origin: 'https://evil.example.test' } })).status, 403);
  assert.equal((await call({ ...withToken(), email: 'nope' }, { env, fetchImpl: cf.fetchImpl, ip: '7.7.10.3' })).status, 422);
  assert.equal(cf.calls.length, 0, 'bots, strangers and bad forms never reach Cloudflare');
  let last; for (let i = 0; i < 6; i++) last = await call(withToken(), { env, fetchImpl: cf.fetchImpl, ip: '7.7.10.4', now: 9_000_000 + i });
  assert.equal(last.status, 429); assert.equal(cf.calls.length, 5, 'the sixth is stopped by the rate limit before Cloudflare is asked');
});

test('the handler never logs or stores a token, an address or Cloudflare\'s answer', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../api/enquiry.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /console\.|remoteip|writeFile|localStorage/, 'no logging, no remoteip, no storage');
});
