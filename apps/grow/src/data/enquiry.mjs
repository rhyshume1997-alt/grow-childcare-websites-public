// The enquiry routes on Grow, and who each one goes to.
//   General enquiries            -> office administration
//   Recruitment, training        -> HR
//   Professional or partner      -> office administration (PROPOSED: the brief did not name a recipient)
//   Clarkston After School, Wedding Crèche Scotland -> LINKS OUT to those businesses' own websites (never emailed from Grow)
// NO mailbox address, person's name or key is stored in this repository. The mailbox for each route is a private Vercel setting,
// GROW_ENQUIRY_ROUTES_JSON, read only by api/enquiry.mjs (ENQUIRY-GOING-LIVE.md). Until live emails are switched on, the form is a
// SIMULATION: nothing is sent, stored or followed up, and it only says which team the message would go to.
import { SERVICES } from './services.mjs';

const env = (k) => globalThis.process?.env?.[k] || null;
// The team a route belongs to (labels only: no addresses).
export const RECIPIENTS = {
  'office-administration': { label: 'Office administration', status: 'unverified' },
  hr: { label: 'HR', status: 'unverified' },
};

// Live emails, decided when the site is BUILT (private build settings, never in the repository). The page needs to know only whether live
// emails are on, whether the sender gets a "we have it" email, and which routes have a mailbox set. Never the addresses themselves.
export function liveBuildConfig(vars = { live: env('GROW_ENQUIRY_LIVE'), ack: env('GROW_ENQUIRY_ACK'), routes: env('GROW_ENQUIRY_ROUTES_JSON'), siteKey: env('GROW_TURNSTILE_SITE_KEY') }) {
  const live = false; // DESIGN EXPERIMENT REV 1: hard-wired simulated, whatever the build settings say (see api/enquiry.mjs)
  let routes = [];
  if (live) { try { const j = JSON.parse(vars.routes ?? ''); if (j && typeof j === 'object' && !Array.isArray(j)) routes = Object.keys(j).filter((k) => Object.hasOwn(j, k) && ['general', 'recruitment', 'training', 'professional'].includes(k)); } catch { routes = []; } }
  // The Turnstile SITE key is public and is read here at build; the secret key is never read at build, only by api/enquiry.mjs. The widget exists only in a live build.
  const siteKey = live && /^[0-9A-Za-z_-]{10,80}$/.test(String(vars.siteKey ?? '')) ? String(vars.siteKey) : null;
  return { live, ack: live && vars.ack === '1', routes, siteKey };
}

// `nudge` is the short note shown under the chooser for that route.
export const ENQUIRY_ROUTES = [
  { key: 'general', label: 'General question', recipient: 'office-administration', nudge: 'General questions go to our office administration team.' },
  { key: 'recruitment', label: 'Working with us (recruitment)', recipient: 'hr', nudge: 'Recruitment enquiries go to HR. This form does not take CVs or application documents. Tell us a little about what you are looking for.' },
  { key: 'training', label: 'Training and development', recipient: 'hr', nudge: 'Training questions go to HR.' },
  { key: 'professional', label: 'School, professional or partner enquiry', recipient: 'office-administration', proposed: true, nudge: 'Enquiries from schools, childcare professionals and organisations go to our office administration team. (Recipient to be confirmed.)' },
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
