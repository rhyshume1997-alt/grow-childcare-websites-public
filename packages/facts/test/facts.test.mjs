import test from 'node:test';
import assert from 'node:assert/strict';
import { getFact, resolveForRender, validateFacts, listFacts, loadFacts } from '../index.mjs';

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
