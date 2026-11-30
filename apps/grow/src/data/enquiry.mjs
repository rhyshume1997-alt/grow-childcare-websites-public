// The enquiry routes on Grow, and who each one goes to. SIMULATED: nothing is sent, stored or followed up.
// Recipients are configured here, in one place. The form never contacts an inbox: the simulation only says which team the
// enquiry would go to. lib/enquiry-delivery.mjs holds the (switched off) delivery code and ENQUIRY-GOING-LIVE.md says how to turn it on. (facts/routing.yaml is the shared copy and is the lead's; see SHARED-REQUESTS.md.)
//   General enquiries            -> office administration
//   Recruitment, training        -> HR
//   Professional or partner      -> office administration (PROPOSED: the brief did not name a recipient)
import { SERVICES } from './services.mjs';

const env = (k) => globalThis.process?.env?.[k] || null;
// The addresses come from the client's email (Lesley): general enquiries to hello@, recruitment and training to hr@. They are
// CLIENT-SUPPLIED and not yet verified, so they are flagged wherever they are shown. They can be overridden at build time with
// GROW_INBOX_OFFICE and GROW_INBOX_HR. NO PERSON'S NAME is stored here: the email named the people who answer each inbox, and whether
// their names may appear is a question for the client (OUTSTANDING-QUESTIONS.md). Nothing here sends anything: sending is simulated.
export const RECIPIENTS = {
  'office-administration': { label: 'Office administration', inbox: env('GROW_INBOX_OFFICE') ?? 'hello@growchildcare.co.uk', status: 'unverified' },
  hr: { label: 'HR', inbox: env('GROW_INBOX_HR') ?? 'hr@growchildcare.co.uk', status: 'unverified' },
};

// `nudge` is the short note shown under the chooser for that route.
export const ENQUIRY_ROUTES = [
  { key: 'general', label: 'A general question', recipient: 'office-administration', nudge: 'General questions go to our office administration team.' },
  { key: 'recruitment', label: 'Working with us (recruitment)', recipient: 'hr', nudge: 'Recruitment enquiries go to HR. This form does not take CVs or application documents. Tell us a little about what you are looking for.' },
  { key: 'training', label: 'Training and development', recipient: 'hr', nudge: 'Training questions go to HR.' },
  { key: 'professional', label: 'A school, professional or partner enquiry', recipient: 'office-administration', proposed: true, nudge: 'Enquiries from schools, childcare professionals and organisations go to our office administration team. (Recipient to be confirmed.)' },
];

export const ROUTE_OPTIONS = [
  ...ENQUIRY_ROUTES.map((r) => [r.key, r.label]),
  ...SERVICES.map((s) => [s.routeKey, `Childcare for my family: ${s.name}`]),
];

export const NUDGES = {
  ...Object.fromEntries(ENQUIRY_ROUTES.map((r) => [r.key, { text: r.nudge, href: null, linkLabel: '' }])),
  ...Object.fromEntries(SERVICES.map((s) => [s.routeKey, { text: s.enquiryNudge, href: s.href, linkLabel: s.linkLabel }])),
};

// The table the (simulated) form uses. Same shape as @grow/enquiry's loadRouting().
export const ROUTING_TABLE = {
  mode: 'simulated', site: 'grow', default: 'general',
  routes: {
    ...Object.fromEntries(ENQUIRY_ROUTES.map((r) => [r.key, { label: RECIPIENTS[r.recipient].label, status: r.proposed ? 'proposed' : RECIPIENTS[r.recipient].status }])),
    ...Object.fromEntries(SERVICES.map((s) => [s.routeKey, { label: s.name, status: s.dest.unconfirmed ? 'missing' : 'unverified' }])),
  },
};
export const enquiryHref = (key) => `/contact?topic=${key}#enquire`;
