// What a reviewer sees when they hover a flagged fact. The register's `source` is internal provenance (briefs, owner
// notes, file names, conflict IDs) and must never reach a page. Same wording as the shared fix on lead/fact-client-labels
// (clientSourceLabel in @grow/facts), kept here so Grow does not depend on it landing first.
export function clientSourceLabel(f) {
  const src = String(f.source ?? '').trim();
  if (f.status === 'missing' || !src) return 'Not supplied yet. Please provide this.';
  if (f.status === 'conflict') return 'Your current website gives different answers. Please confirm which is right.';
  if (/^live\b/i.test(src)) return 'Taken from your current website. Please confirm it is still correct.';
  return 'Draft wording for your approval.';
}
