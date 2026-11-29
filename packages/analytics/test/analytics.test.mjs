import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEvent } from '../index.mjs';
test('allows known events with safe props', () => {
  assert.equal(buildEvent('enquiry_submitted', { site: 'cass', route: 'riverside' }).event, 'enquiry_submitted');
});
test('refuses unknown events and personal data', () => {
  assert.throws(() => buildEvent('page_scroll'));
  assert.throws(() => buildEvent('enquiry_submitted', { email: 'a@b.c' }));
  assert.throws(() => buildEvent('enquiry_submitted', { childAge: '5' }));
});
test('source pack events are allowed', () => {
  for (const e of ['service_selected', 'sister_link_clicked', 'enquiry_started', 'enquiry_submitted']) assert.equal(buildEvent(e, { site: 'cass' }).event, e);
});
