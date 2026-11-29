import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lintText, isProse } from '../scripts/copy-lint.mjs';
import { checkFiles } from '../scripts/ownership-check.mjs';
import { REPO } from '../scripts/lib.mjs';

test('copy lint catches em dashes, American spelling and filler', () => {
  assert.equal(lintText('We are friendly — honest.', 'x').errors.length, 1);
  assert.ok(lintText('Our favorite color', 'x').errors.length >= 2);
  assert.ok(lintText('A world-class service', 'x').errors.length >= 1);
  assert.deepEqual(lintText("We're open from 8am. Call us.", 'x').errors, []);
});
test('ownership: builders may only touch their own app folder', () => {
  const rules = JSON.parse(fs.readFileSync(path.join(REPO, 'ownership.json'), 'utf8'));
  assert.deepEqual(checkFiles('cass/lanyard', ['apps/cass/src/pages/index.astro'], rules).violations, []);
  assert.deepEqual(checkFiles('cass/lanyard', ['packages/seo/index.mjs', 'apps/grow/x'], rules).violations, ['packages/seo/index.mjs', 'apps/grow/x']);
  assert.deepEqual(checkFiles('wedding/seating-board', ['pnpm-lock.yaml'], rules).violations, []);
  assert.equal(checkFiles('lead/scaffold', ['packages/seo/index.mjs'], rules).owner, null);
});
test('copy lint ignores non-prose strings in code but keeps real copy', () => {
  assert.equal(isProse("'M12 4 C 10 8, 14 12, 12 20 L 2.5 -3 Z'"), false);
  assert.equal(isProse("'#263F35'"), false);
  assert.equal(isProse("'grid gap-2'"), true); // two short words still count: class lists live in markup, not strings
  assert.equal(isProse("'enquiry_submitted'"), false);
  assert.equal(isProse("'Please tell us your name.'"), true);
  assert.equal(isProse("'https://example.com/a'"), false);
});
