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
  // Lesley, 30 Nov: staffing follows the national standards (no ratio detail on the page).
  'wedding_creche.staffing_standards': { value: 'Staffing levels follow the National Health and Social Care Standards', status: 'unverified', source: 'Please confirm this wording.' },
  // From the 2026 events price list (relayed 1 Dec). Shown as unverified until Lesley approves publishing them.
  'wedding_creche.consultation': { value: 'a complimentary consultation meeting of up to two hours', status: 'unverified', source: 'From your 2026 price list. Please confirm it can be published.' },
  'wedding_creche.setup_included': { value: 'set up and clear up time at each event', status: 'unverified', source: 'From your 2026 price list. Please confirm it can be published.' },
  'wedding_creche.staff_credentials': { value: 'All our practitioners are SSSC registered, and reference and enhanced disclosure checked', status: 'unverified', source: 'From your 2026 price list. Please confirm it can be published.' },
  'wedding_creche.event_lead': { value: 'A qualified first aider and a member of senior management attend every event to coordinate it', status: 'unverified', source: 'From your 2026 price list. Please confirm it can be published.' },
  'wedding_creche.travel_costs': { value: 'A mileage charge applies outside the Glasgow area. Overnight accommodation costs may apply for late finishes at remote venues, or more than 60 miles from our base', status: 'unverified', source: 'From your 2026 price list. Please confirm it can be published.' },
  'wedding_creche.babysitting_team': { value: 'the same team as the crèche', status: 'unverified', source: 'Please confirm the same team looks after both services.' },
  // Questions Lesley hasn't answered yet (2 Dec). Each is an editable placeholder: replace null with the approved answer, set the
  // status to 'unverified' until it's signed off, and record where it came from. Nothing is guessed here.
  'wedding_creche.price_display': { value: null, status: 'missing', source: 'Not answered yet: should prices be public, shown as starting prices, or given only on enquiry?' },
  'wedding_creche.weddings_per_date': { value: null, status: 'missing', source: 'Not answered yet: can you cover one wedding per date, or several?' },
  'wedding_creche.evening_rate': { value: null, status: 'missing', source: 'Not answered yet: how the rate from 7pm works, and whether it can be published.' },
  'wedding_creche.deposit_terms': { value: null, status: 'missing', source: 'Not answered yet: is there a deposit, and when is it due?' },
  'wedding_creche.cancellation_terms': { value: null, status: 'missing', source: 'Not answered yet: what happens if a booking is cancelled?' },
  // Not shown on any page: pet care was taken off the menu (1 Dec) because nothing supports it. Kept here so the answer has a place.
  'wedding_creche.pet_care': { value: null, status: 'missing', source: 'Not answered yet: do you offer pet care? It stays off the site until you say so.' },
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
