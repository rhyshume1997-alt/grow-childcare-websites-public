// What a reviewer sees when they hover a flagged fact. The register's `source` is internal provenance (file names,
// working notes, conflict IDs) and must never reach a page. Same four wordings as clientSourceLabel on the shared
// fix (lead/fact-client-labels), kept here so this site does not depend on it landing first.
export function clientSourceLabel(f) {
  const src = String(f.source ?? '').trim();
  if (f.status === 'missing' || !src) return 'Not supplied yet. Please provide this.';
  if (f.status === 'conflict') return 'Your current website gives different answers. Please confirm which is right.';
  if (/^live\b/i.test(src)) return 'Taken from your current website. Please confirm it is still correct.';
  return 'Draft wording for your approval.';
}

export const CLIENT_LABELS = [
  'Not supplied yet. Please provide this.',
  'Your current website gives different answers. Please confirm which is right.',
  'Taken from your current website. Please confirm it is still correct.',
  'Draft wording for your approval.',
];
