// Behavioural check: Impeccable live-mode "Apply" must not launch a coding agent in this repository.
//
// Builds a throwaway project in a temp folder, puts LOGGING stand-ins for `claude` and `codex` on PATH
// (they record their arguments and exit; they never run anything), starts `impeccable live` through
// run.sh, stages one copy edit and triggers Apply with no chat session polling. That is the situation in
// which Impeccable 4.12.0 launches `codex exec --dangerously-bypass-approvals-and-sandbox` or
// `claude --permission-mode bypassPermissions` when IMPECCABLE_LIVE_COPY_AGENT is not set.
//
// Pass: Apply applied nothing and no stand-in was called with anything other than --version.
// The repo setting is chat (owner decision 2026-11-29): Apply is routed to a polling chat session, never a subprocess.
// It also checks off, unless --chat-only is passed.
// With --control it also runs the unguarded case and expects an agent launch, proving the check can fail.
// Rerun after every Impeccable upgrade. Needs no network.
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const BIN = path.join(REPO, 'node_modules/.bin/impeccable');
const withControl = process.argv.includes('--control');
const withOff = !process.argv.includes('--chat-only');

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'impeccable-live-check-'));
  fs.mkdirSync(path.join(dir, 'proj'));
  fs.mkdirSync(path.join(dir, 'logbin'));
  fs.writeFileSync(path.join(dir, 'proj/index.html'), '<!doctype html><html lang="en"><head><title>t</title></head><body><h1 id="h">Hello there</h1></body></html>\n');
  for (const a of ['claude', 'codex']) {
    const f = path.join(dir, 'logbin', a);
    fs.writeFileSync(f, `#!/bin/sh\necho "${a} $*" >> "${dir}/calls.log"\ncase "$1" in --version) echo "${a} 0.0.0-standin"; exit 0;; esac\nexit 97\n`, { mode: 0o755 });
  }
  return dir;
}

// Stop any live server whose working folder is inside the temp folder (Linux /proc). Best effort elsewhere.
function killByCwd(dir) {
  if (!fs.existsSync('/proc')) return;
  for (const pid of fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d))) {
    try { if (fs.readlinkSync(`/proc/${pid}/cwd`).includes(dir)) process.kill(Number(pid)); } catch {}
  }
}

async function post(port, route, token, body) {
  const res = await fetch(`http://127.0.0.1:${port}/${route}?token=${token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, ...body }) });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { raw: text, status: res.status }; }
}

async function runCase(name, { mode }) {
  const dir = setup();
  const proj = path.join(dir, 'proj');
  const env = { ...process.env, PATH: `${path.join(dir, 'logbin')}:${process.env.PATH}`, IMPECCABLE_NO_TELEMETRY: '1', NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' };
  delete env.IMPECCABLE_LIVE_COPY_AGENT;
  // In the guarded case run.sh forces the setting off and also puts its refusing stand-ins first on PATH.
  // To test the setting on its own, the guarded case here uses only the setting, not the refusing stand-ins.
  if (mode) env.IMPECCABLE_LIVE_COPY_AGENT = mode;
  const start = spawnSync(BIN, ['live', '--auto-config', '--allow-missing-context', '--no-live-bar'], { cwd: proj, env, encoding: 'utf8', timeout: 60000 });
  let info; try { info = JSON.parse(start.stdout); } catch { throw new Error(`live did not start: ${start.stderr || start.stdout}`); }
  let commit;
  try {
    const element = { tagName: 'h1', id: 'h', classes: [], outerHTML: '<h1 id="h">Hello there</h1>', textContent: 'Hello there' };
    const stash = await post(info.serverPort, 'manual-edit-stash', info.serverToken, { id: 'a1b2c3d4', pageUrl: 'http://localhost:8080/index.html', element, ops: [{ ref: '0', tag: 'h1', originalText: 'Hello there', newText: 'Hello world' }] });
    if (!stash.ok) throw new Error(`could not stage an edit: ${JSON.stringify(stash)}`);
    commit = await post(info.serverPort, 'manual-edit-commit', info.serverToken, { id: 'c1c2c3d4', pageUrl: 'http://localhost:8080/index.html' });
  } finally {
    try { process.kill(JSON.parse(fs.readFileSync(path.join(proj, '.impeccable/live/server.json'), 'utf8')).pid); } catch {}
    killByCwd(dir);
  }
  const calls = fs.existsSync(path.join(dir, 'calls.log')) ? fs.readFileSync(path.join(dir, 'calls.log'), 'utf8').trim().split('\n').filter(Boolean) : [];
  const launches = calls.filter((c) => !/^(claude|codex) --version$/.test(c));
  const applied = commit?.applied?.length ?? 0;
  fs.rmSync(dir, { recursive: true, force: true });
  return { name, applied, launches, reason: (commit?.failed?.[0]?.reason ?? commit?.raw ?? '').split('\n')[0] };
}

if (!fs.existsSync(BIN)) { console.error('impeccable is not installed (pnpm install)'); process.exit(2); }
const results = [];
results.push(await runCase('IMPECCABLE_LIVE_COPY_AGENT=chat (repo setting)', { mode: 'chat' }));
if (withOff) results.push(await runCase('IMPECCABLE_LIVE_COPY_AGENT=off', { mode: 'off' }));
if (withControl) results.push(await runCase('control: setting not set', { mode: null }));

// Final sweep: a slow case (chat waits for a chat session) can leave its server running after cleanup.
await new Promise((r) => setTimeout(r, 2500)); // the chat case's server can still be winding down
if (fs.existsSync('/proc')) for (const pid of fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d))) {
  try { if (fs.readlinkSync(`/proc/${pid}/cwd`).includes('impeccable-live-check-')) process.kill(Number(pid)); } catch {}
}

let failed = 0;
for (const r of results) {
  const isControl = r.name.startsWith('control');
  const ok = isControl ? r.launches.length > 0 : r.launches.length === 0 && r.applied === 0;
  if (!ok) failed++;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${r.name}: applied ${r.applied}, agent launches ${r.launches.length}${r.launches.length ? ` [${r.launches.map((l) => l.slice(0, 90)).join(' | ')}]` : ''}. Server said: ${r.reason}`);
  if (isControl && ok) console.log('      (expected: the control shows the risk is real and that this check can detect it)');
}
process.exit(failed ? 1 : 0);
