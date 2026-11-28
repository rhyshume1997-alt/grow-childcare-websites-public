// Fails a builder branch that touches files outside its owned paths (ownership.json at the repo root).
// Usage: node ownership-check.mjs [base-ref] [branch-name]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { REPO } from './lib.mjs';

export function matches(file, pattern) {
  if (pattern.endsWith('/**')) return file.startsWith(pattern.slice(0, -2));
  return file === pattern;
}
export function checkFiles(branch, files, rules) {
  const owner = rules.builders.find((b) => branch.startsWith(b.branchPrefix + '/'));
  if (!owner) return { owner: null, violations: [] }; // lead branches are reviewed by the owner, not path-restricted
  const allowed = [...owner.paths, ...rules.allowedForEveryBuilder];
  return { owner: owner.name, violations: files.filter((f) => !allowed.some((p) => matches(f, p))) };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const rules = JSON.parse(fs.readFileSync(path.join(REPO, 'ownership.json'), 'utf8'));
  const base = process.argv[2] || 'origin/main';
  const branch = process.argv[3] || process.env.GITHUB_HEAD_REF || execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: REPO }).toString().trim();
  const files = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: REPO }).toString().split('\n').filter(Boolean);
  const { owner, violations } = checkFiles(branch, files, rules);
  console.log(`branch ${branch}: owner ${owner ?? 'lead (not path-restricted)'}, ${files.length} files changed`);
  for (const v of violations) console.log('FAIL  outside owned paths: ' + v);
  process.exit(violations.length ? 1 : 0);
}
