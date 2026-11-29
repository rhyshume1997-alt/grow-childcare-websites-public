import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateEnquiry, validateEnquiry, acknowledgementText } from '../simulate.mjs';
import { loadRouting } from '../routing.mjs';

const ok = { name: 'Test Parent', email: 'parent@example.com', message: 'Hello' };

test('every site loads a simulated table with a valid default route', () => {
  for (const s of ['wedding-creche', 'cass', 'grow']) {
    const t = loadRouting(s);
    assert.equal(t.mode, 'simulated');
    assert.ok(t.routes[t.default], `${s} default route exists`);
  }
});
test('CASS routes to each of the six service managers and falls back to general', () => {
  const t = loadRouting('cass');
  for (const r of ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock']) {
    const res = simulateEnquiry(t, { ...ok, route: r });
    assert.equal(res.routeKey, r);
    assert.equal(res.sent, false);
  }
  const fb = simulateEnquiry(t, { ...ok, route: 'nowhere' });
  assert.equal(fb.routeKey, 'cass-general');
  assert.equal(fb.fellBack, true);
});
test('nothing is ever sent and no follow-ups are scheduled', () => {
  const res = simulateEnquiry(loadRouting('grow'), ok);
  assert.equal(res.simulated, true);
  assert.equal(res.sent, false);
  assert.deepEqual(res.followUps, []);
});
test('acknowledgement says it is not a booking confirmation', () => {
  assert.match(acknowledgementText('X'), /not a booking confirmation/);
  assert.doesNotMatch(acknowledgementText('X'), /—/);
});
test('honeypot looks like success but routes nothing', () => {
  const res = simulateEnquiry(loadRouting('cass'), { ...ok, company_website: 'spam.example' });
  assert.equal(res.ok, true);
  assert.equal(res.routed, false);
});
test('validation errors and sensitive fields are refused', () => {
  assert.ok(validateEnquiry({ name: '', email: 'x' }).name);
  assert.ok(validateEnquiry({ ...ok, medical: 'asthma' }).medical);
  assert.equal(simulateEnquiry(loadRouting('cass'), { ...ok, allergies: 'nuts' }).ok, false);
});
test('a table not in simulated mode is refused', () => {
  assert.throws(() => simulateEnquiry({ mode: 'live', routes: {} }, ok), /not in simulated mode/);
});
