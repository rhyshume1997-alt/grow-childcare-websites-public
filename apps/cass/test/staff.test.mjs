// The private staff setting (CASS_STAFF_JSON): what it accepts, what it refuses, and that without it nothing changes.
// Every name used here is fictional on purpose (staff-fixture.mjs). Real names are never written in this repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { FIXTURE } from './staff-fixture.mjs';
const { checkStaff, parseStaff, applyStaff, centralFor } = await import(path.join(app, 'src/lib/staff.ts'));
const IDS = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];

const profiles = () => IDS.map((id) => ({ id, name: null, role: 'Service manager', intro: null, photo: null, approvedBy: null }));
const bad = (mutate) => { const c = JSON.parse(JSON.stringify(FIXTURE)); mutate(c); return checkStaff(c, IDS).join(' '); };

test('without the setting nothing changes: no names, no office team, every profile keeps its placeholder', () => {
  assert.equal(parseStaff(undefined, IDS), null);
  assert.equal(parseStaff('', IDS), null);
  const p = profiles();
  assert.equal(applyStaff(p, null), p);
  assert.deepEqual(centralFor(null, 'cass'), []);
});

test('a good setting is accepted, fills the named managers, and leaves any unnamed one as a placeholder', () => {
  assert.deepEqual(checkStaff(FIXTURE, IDS), []);
  const partial = parseStaff(JSON.stringify({ managers: { riverside: { name: 'Alex Example' } } }), IDS);
  const out = applyStaff(profiles(), partial);
  assert.equal(out.find((p) => p.id === 'riverside').name, 'Alex Example');
  assert.match(out.find((p) => p.id === 'riverside').approvedBy, /Family Handbook/);
  assert.equal(out.find((p) => p.id === 'carlibar').name, null, 'a manager the setting does not name stays a placeholder');
  assert.equal(out.every((p) => p.photo === null && p.intro === null), true, 'no photographs or introductions come from the setting');
});

test('only people whose audience includes cass are shown here, so the HR contact for Grow never appears on this site', () => {
  const s = parseStaff(JSON.stringify(FIXTURE), IDS);
  assert.deepEqual(centralFor(s, 'cass').map((p) => p.name), ['Pat Director', 'Quinn Office']);
  assert.deepEqual(centralFor(s, 'grow').map((p) => p.name), ['Robin People']);
  assert.equal(centralFor(s, 'cass').find((p) => p.enquiries).name, 'Quinn Office');
});

test('the check catches each mistake in plain words', () => {
  assert.throws(() => parseStaff('{not json', IDS), /not valid JSON/);
  assert.match(bad((c) => { c.managers.nowhere = { name: 'Alex Example' }; }), /"nowhere" is not a service/);
  assert.match(bad((c) => { c.managers.riverside.photo = '/staff/a.jpg'; }), /Photographs, introductions and quotes are not loaded this way/);
  assert.match(bad((c) => { c.managers.riverside.intro = 'Hello'; }), /not loaded this way/);
  assert.match(bad((c) => { c.central[0].quote = 'x'; }), /not loaded this way/);
  assert.match(bad((c) => { c.managers.riverside.nickname = 'x'; }), /unknown field "nickname"/);
  assert.match(bad((c) => { c.managers.riverside.name = '<b>x</b>'; }), /needs a name/);
  assert.match(bad((c) => { c.managers.riverside.name = 'A'; }), /needs a name/);
  assert.match(bad((c) => { c.managers.riverside.role = 'x'.repeat(61); }), /role that is not short plain text/);
  assert.match(bad((c) => { c.central[1].email = 'not-an-address'; }), /email address that does not look right/);
  assert.match(bad((c) => { c.central[0].audience = ['everyone']; }), /needs "audience"/);
  assert.match(bad((c) => { c.central[0].audience = []; }), /needs "audience"/);
  assert.match(bad((c) => { c.central[0].enquiries = true; }), /only one person can be the enquiries contact/);
  assert.match(bad((c) => { c.central[2].enquiries = true; c.central[1].enquiries = false; }), /audience must include "cass"/);
  assert.match(bad((c) => { c.central[0].title = ''; }), /needs a title/);
  assert.match(bad((c) => { c.central[0].does = 'x'.repeat(201); }), /"does" line/);
  assert.match(bad((c) => { c.extra = 1; }), /unknown top level field "extra"/);
  assert.match(checkStaff([], IDS).join(' '), /must be an object/);
  assert.throws(() => parseStaff(JSON.stringify({ managers: { riverside: { name: '1' } } }), IDS), /needs a name/);
});
