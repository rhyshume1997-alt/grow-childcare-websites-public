// CASS data layer. Build time only.
// One dataset: the lead's register (facts/business.yaml, including cass.directory) plus the simulated routing table. Every lookup goes through the shared resolveForRender guard, so SITE_ENV=production fails the build on any
// rendered fact that is not verified.
import { loadFacts, resolveForRender } from '@grow/facts';
import { loadRouting } from '@grow/enquiry/routing';
import { SITE_KEY } from '../site.mjs';
import localFacts from '../data/local-facts.json';
import enquiryRouting from '../data/enquiry-routing.json';
import { checkEnquiryRouting, type EnquiryRoutingConfig } from './enquiry-routing';
import pricingData from '../data/pricing.json';
import { loadPricing, type PricingData } from './pricing';

export const SERVICE_IDS = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

// The routing table from the register, with the general route from src/data/enquiry-routing.json on top. This site is for customers, so the
// register's recruitment route is dropped: there is no way to start a recruitment or training enquiry here.
// Still SIMULATED: the table's mode stays "simulated" and the build stops if the routing file says anything else.
const routingProblems = checkEnquiryRouting(enquiryRouting as unknown as EnquiryRoutingConfig);
if (routingProblems.length) throw new Error(`src/data/enquiry-routing.json: ${routingProblems.join(' ')}`);
const baseRouting = loadRouting(SITE_KEY);
export const routing = {
  ...baseRouting,
  routes: {
    ...Object.fromEntries(Object.entries(baseRouting.routes).filter(([k]) => k !== 'recruitment')),
    ...Object.fromEntries(Object.entries(enquiryRouting.routes).map(([k, r]) => [k, { label: r.label, inbox: r.inbox, status: r.status, note: r.handledBy }])),
  },
};

// What the enquiry form (a client side island) is given. It only needs to know whether a route has an address, so the addresses themselves are
// left out of the page: nothing here puts a mailbox in the page source. (The service mailboxes that are shown as text come from the facts below.)
export const routingForClient = {
  ...routing,
  routes: Object.fromEntries(Object.entries(routing.routes).map(([k, r]) => [k, { ...r, inbox: (r as { inbox: string | null }).inbox ? 'on file' : null, note: undefined }])),
};

// Routing inboxes, shaped like facts so they carry their status (all unverified) and can be flagged.
const routeFacts = Object.fromEntries(
  Object.entries(routing.routes).map(([key, r]) => [key, { inbox: { value: (r as { inbox: string | null }).inbox, status: (r as { status: string }).status, source: 'facts/routing.yaml (simulated)' } }]),
);
// `local` holds the claims written for this site that are not in the lead's register yet (src/data/local-facts.json). They have the same shape
// and go through the same guard, so a production build stops on any of them that is not verified.
export const dataset = { ...loadFacts(), route: routeFacts, local: localFacts, pricing: loadPricing(pricingData as unknown as PricingData, process.env.CASS_PRICING_JSON) };

// What a visitor sees when they hover a mark. Client-safe wording only: nothing about files, registers, notes, conflicts or who wrote what.
// It depends on the status and on where the claim came from, never on the stored source text, which is internal.
export function clientSourceLabel(status: string, path: string, source: string | null): string {
  if (status === 'missing') return 'Not supplied yet. Please provide this.';
  if (status === 'conflict') return 'Your current website gives different answers. Please confirm which is right.';
  if (status === 'held_back') return 'Not shown until you confirm it.';
  if (status === 'proposed' || /builder draft/i.test(source ?? '')) return 'Draft wording for your approval.';
  if (path.startsWith('local.') || path.startsWith('pricing.')) return 'Supplied by you. Please confirm it is correct.';
  return 'Taken from your current website. Please confirm it is still correct.';
}

export function fact(path: string) {
  return resolveForRender(path, { data: dataset });
}

// Route options for the enquiry form. Values are the keys in facts/routing.yaml.
export const ROUTE_OPTIONS: [string, string][] = [
  ['cass-general', 'General enquiry'],
  ...SERVICE_IDS.map((id) => [id, String(fact(`cass.directory.services.${id}.name`).value)] as [string, string]),
  ['holiday-club', 'Holiday club'],
];

// Every school with the service that covers it, A to Z. The names come from the (unverified) service facts.
export function schoolIndex() {
  const rows: { school: string; serviceId: ServiceId; serviceName: string }[] = [];
  for (const id of SERVICE_IDS) {
    const serviceName = String(fact(`cass.directory.services.${id}.name`).value);
    for (const school of fact(`cass.directory.services.${id}.schools`).value as string[]) rows.push({ school, serviceId: id, serviceName });
  }
  return rows.sort((a, b) => a.school.localeCompare(b.school, 'en-GB'));
}

// "A, B and C"
export function andList(items: string[]) {
  if (items.length < 2) return items.join('');
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}

export function telHref(display: string) {
  return 'tel:' + display.replace(/\s+/g, '');
}

// What a service offers. The client supplied list (local.svc.<id>.offers) wins where it exists. Where it is missing the register's list is used
// (copied from the live site, unconfirmed). Either way the answer is a fact, so it carries its mark. Never assume every option is at every service.
export function offersPath(id: string) {
  return fact(`local.svc.${id}.offers`).status === 'missing' ? `cass.directory.services.${id}.offers` : `local.svc.${id}.offers`;
}
export function offersOf(id: string): string[] {
  return (fact(offersPath(id)).value as string[] | null) ?? [];
}

// The services that run a kind of childcare, for example /breakfast/i.
export function servicesOffering(pattern: RegExp) {
  return SERVICE_IDS.filter((id) => offersOf(id).some((o) => pattern.test(o))).map((id) => ({ id, name: String(fact(`cass.directory.services.${id}.name`).value) }));
}

// Names of the services with a walking bus (client supplied, unconfirmed).
export function walkingBusServices() {
  const ids = (fact('local.school_run.walking_bus').value as string[] | null) ?? [];
  return ids.map((id) => ({ id, name: String(fact(`cass.directory.services.${id}.name`).value) }));
}
