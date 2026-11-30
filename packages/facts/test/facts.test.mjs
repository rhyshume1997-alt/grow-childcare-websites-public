import test from 'node:test';
import assert from 'node:assert/strict';
import { clientSourceLabel, getFact, resolveForRender, validateFacts, listFacts, loadFacts, displayValue } from '../index.mjs';

const data = {
  a: { value: 'x', status: 'verified', source: 'client email' },
  b: { value: 'y', status: 'unverified', source: 'live site' },
  c: { value: null, status: 'missing', source: null },
  d: { value: 'CS1', status: 'held_back', source: 'register' },
  nested: { e: { value: 1, status: 'conflict', source: 'two pages' } },
};

test('getFact reads dotted paths and rejects unknown ones', () => {
  assert.equal(getFact('nested.e', data).status, 'conflict');
  assert.throws(() => getFact('nope', data), /Unknown fact/);
});
test('preview renders flagged facts; missing, held_back and conflict never show a value', () => {
  assert.equal(resolveForRender('b', { env: {}, data }).showValue, true);
  assert.equal(resolveForRender('b', { env: {}, data }).flagged, true);
  for (const p of ['c', 'd', 'nested.e']) assert.equal(resolveForRender(p, { env: {}, data }).showValue, false, p);
});
test('production guard blocks every non-verified fact', () => {
  const env = { SITE_ENV: 'production' };
  assert.equal(resolveForRender('a', { env, data }).flagged, false);
  for (const p of ['b', 'c', 'd', 'nested.e']) assert.throws(() => resolveForRender(p, { env, data }), /Production build blocked/, p);
});
test('validation demands a source for anything not missing', () => {
  assert.deepEqual(validateFacts(data), []);
  assert.match(validateFacts({ z: { value: 1, status: 'unverified', source: null } })[0], /needs a source/);
});
test('the real register is valid and has no verified facts yet', () => {
  const real = loadFacts();
  assert.deepEqual(validateFacts(real), []);
  assert.equal(listFacts(real).filter((f) => f.status === 'verified').length, 0);
});
test('list items render one at a time, with placeholders when hidden or out of range', () => {
  const d = { l: { value: ['first', 'second'], status: 'proposed', source: 'brief' }, m: { value: null, status: 'missing', source: null }, s: { value: 'x', status: 'unverified', source: 'site' } };
  assert.equal(displayValue(resolveForRender('l', { env: {}, data: d }), 1), 'second');
  assert.equal(displayValue(resolveForRender('l', { env: {}, data: d }), 5), '[l[5]]');
  assert.equal(displayValue(resolveForRender('m', { env: {}, data: d }), 0, 'TBC'), 'TBC');
  assert.throws(() => displayValue(resolveForRender('s', { env: {}, data: d }), 0), /not a list/);
  assert.throws(() => resolveForRender('l', { env: { SITE_ENV: 'production' }, data: d }), /Production build blocked/);
});

test('tooltips never expose internal provenance', () => {
  const cases = [
    [{ status: 'unverified', source: 'live /our-services' }, /current website/],
    [{ status: 'proposed', source: 'owner brief, subject to client approval' }, /Draft wording/],
    [{ status: 'proposed', source: 'source pack Rev 1, Wedding builder.md' }, /Draft wording/],
    [{ status: 'missing', source: null }, /Not supplied/],
    [{ status: 'conflict', source: 'live site says 7.30am. Conflict C1.' }, /different answers/],
  ];
  for (const [f, re] of cases) {
    const label = clientSourceLabel(f);
    assert.match(label, re);
    assert.doesNotMatch(label, /owner|brief|builder|source pack|Conflict C\d|\.md|\.yaml/i);
  }
});
