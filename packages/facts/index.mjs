// Facts register loader. Reads facts/business.yaml at build time. Never import this in browser code.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { siteEnv } from '@grow/config';

export const STATUSES = Object.freeze(['verified', 'unverified', 'proposed', 'conflict', 'held_back', 'missing']);
// Find the repository root by walking up to pnpm-workspace.yaml. Works from source and from bundled build chunks.
function repoRoot(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml')) && fs.existsSync(path.join(dir, 'facts'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) throw new Error('Could not find the repository root (pnpm-workspace.yaml) from ' + start);
    dir = up;
  }
}
export const FACTS_FILE = process.env.GROW_FACTS_FILE || path.join(repoRoot(), 'facts/business.yaml');

let cache = null;
export function loadFacts(file = FACTS_FILE) {
  if (!cache || cache.file !== file) cache = { file, data: YAML.parse(fs.readFileSync(file, 'utf8')) };
  return cache.data;
}
export function resetFactsCache() { cache = null; }

function isFact(node) { return node && typeof node === 'object' && 'status' in node && 'value' in node; }

export function getFact(dotted, data = loadFacts()) {
  const node = dotted.split('.').reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), data);
  if (!isFact(node)) throw new Error(`Unknown fact "${dotted}". Add it to facts/business.yaml (lead only) or request it in FACTS-NEEDED.md.`);
  if (!STATUSES.includes(node.status)) throw new Error(`Fact "${dotted}" has invalid status "${node.status}"`);
  return { path: dotted, value: node.value, status: node.status, source: node.source ?? null, note: node.note ?? null };
}

// The production guard. In production, only verified facts may render.
export function resolveForRender(dotted, { env = process.env, data } = {}) {
  const fact = getFact(dotted, data ?? loadFacts());
  const mode = siteEnv(env);
  if (mode === 'production' && fact.status !== 'verified') {
    throw new Error(`Production build blocked: fact "${dotted}" is ${fact.status}, not verified. Source: ${fact.source ?? 'none'}`);
  }
  // held_back and missing facts never show their value, even in previews.
  const showValue = fact.status !== 'missing' && fact.status !== 'held_back' && fact.status !== 'conflict' && fact.value !== null;
  return { ...fact, mode, showValue, flagged: fact.status !== 'verified' };
}

// What <Fact> shows. With an index it renders one item of a list fact
// (shared request from the Wedding builder, 2026-11-29).
export function displayValue(f, index, placeholder) {
  const label = index === undefined ? `[${f.path}]` : `[${f.path}[${index}]]`;
  if (!f.showValue) return placeholder ?? label;
  if (index === undefined) return Array.isArray(f.value) ? f.value.join(', ') : String(f.value);
  if (!Array.isArray(f.value)) throw new Error(`Fact "${f.path}" is not a list, so it can't take an index`);
  const item = f.value[index];
  if (item === undefined || item === null) return placeholder ?? label;
  if (typeof item === 'object') throw new Error(`Fact "${f.path}[${index}]" is an object; render its fields explicitly`);
  return String(item);
}

// What a reviewer sees when they hover a flagged fact. The register's `source`
// field is internal provenance (briefs, owner notes, conflict IDs) and must
// never reach a page, so the tooltip only says where the wording came from in
// terms the client recognises.
export function clientSourceLabel(f) {
  const src = String(f.source ?? '').trim();
  if (f.status === 'missing' || !src) return 'Not supplied yet. Please provide this.';
  if (f.status === 'conflict') return 'Your current website gives different answers. Please confirm which is right.';
  if (/^live\b/i.test(src)) return 'Taken from your current website. Please confirm it is still correct.';
  return 'Draft wording for your approval.';
}

export function listFacts(data = loadFacts()) {
  const out = [];
  (function walk(node, prefix) {
    if (isFact(node)) { out.push({ path: prefix, ...node }); return; }
    if (node && typeof node === 'object' && !Array.isArray(node)) for (const [k, v] of Object.entries(node)) walk(v, prefix ? `${prefix}.${k}` : k);
  })(data, '');
  return out;
}

export function validateFacts(data = loadFacts()) {
  const problems = [];
  for (const f of listFacts(data)) {
    if (!STATUSES.includes(f.status)) problems.push(`${f.path}: invalid status "${f.status}"`);
    if (f.status !== 'missing' && (f.source === null || f.source === undefined || f.source === '')) problems.push(`${f.path}: status ${f.status} needs a source`);
    if (f.status === 'verified' && (f.value === null || f.value === undefined)) problems.push(`${f.path}: verified fact has no value`);
  }
  return problems;
}
