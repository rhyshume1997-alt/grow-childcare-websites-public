// Client-supplied facts that aren't in the shared facts register yet (requested in FACTS-NEEDED.md).
// They render exactly like <Fact>: a visible status flag in previews, and a production build refuses them,
// so nothing here can go live until it's verified and moved into facts/business.yaml.
import { siteEnv } from '@grow/config';

type Status = 'unverified' | 'proposed' | 'missing';
type Pending = { value: string | null; status: Status; source: string };

export const PENDING: Record<string, Pending> = {
  'wedding_creche.creche_capacity': { value: 'up to 32 children', status: 'unverified', source: "Please confirm. We’ll check it against the Care Inspectorate register before publishing." },
  'wedding_creche.creche_age_range': { value: '3 months to 12 years', status: 'unverified', source: "Please confirm. We’ll check it against the Care Inspectorate register before publishing." },
  'wedding_creche.care_inspectorate_number': { value: 'CS2026000473', status: 'unverified', source: "Please confirm. We’ll check it against the official Care Inspectorate register before publishing." },
  // Lesley, 30 Nov: babysitting is not a registered service, and it's staffed by the same team as the crèche.
  'wedding_creche.babysitting_regulation': { value: 'not a registered service', status: 'unverified', source: 'Please confirm this is how you would like babysitting described.' },
  // Lesley, 30 Nov: staffing follows the national standards (no ratio detail on the page), and insurance wording is
  // neutral: no named insurer, specialist insurance arranged for each booking.
  'wedding_creche.staffing_standards': { value: 'Staffing levels follow the National Health and Social Care Standards', status: 'unverified', source: 'Please confirm this wording.' },
  'wedding_creche.insurance': { value: 'Specialist insurance is arranged for each booking', status: 'unverified', source: 'Please confirm this is in place before it is published.' },
  'wedding_creche.babysitting_team': { value: 'the same team as the crèche', status: 'unverified', source: 'Please confirm the same team looks after both services.' },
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
