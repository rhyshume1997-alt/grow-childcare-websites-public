import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lintText } from '../scripts/copy-lint.mjs';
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
