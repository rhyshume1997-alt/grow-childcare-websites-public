// Verifies the Impeccable safety requirements. Exit 1 if any check fails.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

// 1. Pinned version
const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
check('impeccable pinned to 4.12.0 in root package.json', rootPkg.devDependencies?.impeccable === '4.12.0', rootPkg.devDependencies?.impeccable);
let installed = null;
try { installed = JSON.parse(fs.readFileSync(path.join(REPO, 'node_modules/impeccable/package.json'), 'utf8')).version; } catch {}
check('installed impeccable is 4.12.0', installed === '4.12.0', installed ?? 'not installed');

// 2. Engine binary matches the checksum shipped in the package
const manifest = path.join(REPO, 'node_modules/impeccable/skill/scripts/engine-checksums.txt');
const target = `${{ darwin: 'darwin', linux: 'linux', win32: 'windows' }[process.platform]}-${process.arch}`;
let enginePath = null;
for (const cand of [path.join(REPO, `node_modules/@impeccable/cli-${target}/bin/impeccable`), path.join(REPO, `node_modules/.pnpm/node_modules/@impeccable/cli-${target}/bin/impeccable`)]) if (fs.existsSync(cand)) enginePath = cand;
if (enginePath && fs.existsSync(manifest)) {
  const digest = crypto.createHash('sha256').update(fs.readFileSync(enginePath)).digest('hex');
  const expected = fs.readFileSync(manifest, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).find((p) => p[1] === `impeccable-${target}`)?.[2];
  check('engine binary sha256 matches the shipped checksum manifest', digest === expected, `${digest.slice(0, 16)}... vs ${String(expected).slice(0, 16)}...`);
  const strings = fs.readFileSync(enginePath).toString('latin1');
  check('engine contains the live-mode agent launch (risk confirmed present, so the guard is needed)', strings.includes('bypassPermissions') && strings.includes('--dangerously-bypass-approvals-and-sandbox') && strings.includes('IMPECCABLE_LIVE_COPY_AGENT'));
} else check('engine binary found for checksum check', false, `looked for @impeccable/cli-${target}`);

// 3. Guard forces settings and shadows the agent commands
const env = spawnSync('sh', [path.join(HERE, 'run.sh'), 'sh', '-c', 'echo "$IMPECCABLE_LIVE_COPY_AGENT|$IMPECCABLE_NO_TELEMETRY|$(command -v claude)|$(command -v codex)"'], { encoding: 'utf8', env: { ...process.env, IMPECCABLE_LIVE_COPY_AGENT: 'claude' } }).stdout.trim().split('|');
check('run.sh forces IMPECCABLE_LIVE_COPY_AGENT=chat even if the caller set it otherwise', env[0] === 'chat', env[0]);
check('run.sh forces telemetry off', env[1] === '1');
check('claude on PATH inside the guard is the refusing stand-in', env[2] === path.join(HERE, 'bin/claude'), env[2]);
check('codex on PATH inside the guard is the refusing stand-in', env[3] === path.join(HERE, 'bin/codex'), env[3]);
for (const [bin, args] of [['claude', ['--print', '--permission-mode', 'bypassPermissions']], ['codex', ['exec', '--dangerously-bypass-approvals-and-sandbox']]]) {
  const r = spawnSync('sh', [path.join(HERE, 'run.sh'), bin, ...args], { encoding: 'utf8' });
  check(`stand-in ${bin} refuses a permission-bypass launch (exit 97)`, r.status === 97, `exit ${r.status}`);
}

// 4. No package defines the script live mode would run after applying edits
const pkgs = [path.join(REPO, 'package.json'), ...['apps', 'packages'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).map((n) => path.join(REPO, d, n, 'package.json')))].filter((p) => fs.existsSync(p));
const withHook = pkgs.filter((p) => JSON.parse(fs.readFileSync(p, 'utf8')).scripts?.['impeccable:manual-edit-validate']);
check('no package.json defines impeccable:manual-edit-validate', withHook.length === 0, withHook.join(', '));

// 5. Claude Code project settings carry the same environment for builder sessions
const settingsFile = path.join(REPO, '.claude/settings.json');
const settings = fs.existsSync(settingsFile) ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {};
check('.claude/settings.json sets IMPECCABLE_LIVE_COPY_AGENT=chat', settings.env?.IMPECCABLE_LIVE_COPY_AGENT === 'chat');
check('.claude/settings.json sets IMPECCABLE_NO_TELEMETRY=1', settings.env?.IMPECCABLE_NO_TELEMETRY === '1');
check('.claude/settings.json denies direct (unguarded) Impeccable live commands', (settings.permissions?.deny || []).some((r) => r.includes('impeccable live')));
check('.claude/settings.json denies the bypass flags and the claude or codex copy agents', ['bypassPermissions', 'dangerously-bypass-approvals-and-sandbox', 'IMPECCABLE_LIVE_COPY_AGENT=claude', 'IMPECCABLE_LIVE_COPY_AGENT=codex'].every((x) => (settings.permissions?.deny || []).some((r) => r.includes(x))));
check('root package.json runs live mode only through the guard', (rootPkg.scripts?.['impeccable:live'] || '').startsWith('sh tools/impeccable-guard/run.sh'));
check('.claude/settings.json does not use bypassPermissions as default mode', settings.permissions?.defaultMode !== 'bypassPermissions');

for (const r of results) console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`impeccable safety: ${results.length - failed}/${results.length} checks pass`);
process.exit(failed ? 1 : 0);
