// Client-supplied facts that aren't in the shared facts register yet (requested in FACTS-NEEDED.md).
// They render exactly like <Fact>: a visible status flag in previews, and a production build refuses them,
// so nothing here can go live until it's verified and moved into facts/business.yaml.
import { siteEnv } from '@grow/config';

type Status = 'unverified' | 'proposed' | 'missing';
type Pending = { value: string | null; status: Status; source: string };

export const PENDING: Record<string, Pending> = {
  'wedding_creche.creche_capacity': { value: 'up to 32 children', status: 'unverified', source: 'Client feedback, 30 Nov 2026. To be checked against the Care Inspectorate register before publication' },
  'wedding_creche.creche_age_range': { value: '3 months to 12 years', status: 'unverified', source: 'Client feedback, 30 Nov 2026. To be checked against the Care Inspectorate register before publication' },
  'wedding_creche.care_inspectorate_number': { value: 'CS2026000473', status: 'unverified', source: 'Supplied by the client, 30 Nov 2026. Not yet checked against the official Care Inspectorate register' },
  'wedding_creche.babysitting_regulation': { value: null, status: 'missing', source: "How the separate babysitting service is regulated, if at all. It isn't covered by the crèche registration" },
};

export const FLAG_LABELS: Record<Status, string> = {
  unverified: 'Unverified', proposed: 'Proposed, awaiting approval', missing: 'Missing, to be supplied',
};

export function pendingFact(path: string, env: Record<string, string | undefined> = process.env) {
  const f = PENDING[path];
  if (!f) throw new Error(`Unknown pending fact "${path}"`);
  if (siteEnv(env) === 'production') throw new Error(`Production build blocked: "${path}" is ${f.status}, not verified (${f.source})`);
  return { path, ...f };
}
