import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (args, env = {}) => spawnSync('sh', [path.join(HERE, 'run.sh'), ...args], { encoding: 'utf8', env: { ...process.env, ...env } });

test('guard overrides a caller who tries to enable the claude copy agent', () => {
  assert.equal(run(['sh', '-c', 'echo $IMPECCABLE_LIVE_COPY_AGENT'], { IMPECCABLE_LIVE_COPY_AGENT: 'claude' }).stdout.trim(), 'chat');
});
test('stand-in claude refuses bypassPermissions', () => {
  const r = run(['claude', '--print', '--permission-mode', 'bypassPermissions', 'apply edits']);
  assert.equal(r.status, 97);
  assert.match(r.stderr, /refused/);
});
test('stand-in codex refuses the sandbox bypass flag', () => {
  assert.equal(run(['codex', 'exec', '--dangerously-bypass-approvals-and-sandbox']).status, 97);
});
