// CASS data layer. Build time only.
// One dataset: the lead's register (facts/business.yaml, including cass.directory) plus the simulated routing table. Every lookup goes through the shared resolveForRender guard, so SITE_ENV=production fails the build on any
// rendered fact that is not verified.
import { loadFacts, resolveForRender } from '@grow/facts';
import { loadRouting } from '@grow/enquiry/routing';
import type { LanyardMember } from '../components/lanyard/TeamLanyardRail';
import { SITE_KEY } from '../site.mjs';
import localFacts from '../data/local-facts.json';

export const SERVICE_IDS = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export const routing = loadRouting(SITE_KEY);

// Routing inboxes, shaped like facts so they carry their status (all unverified) and can be flagged.
const routeFacts = Object.fromEntries(
  Object.entries(routing.routes).map(([key, r]) => [key, { inbox: { value: (r as { inbox: string | null }).inbox, status: (r as { status: string }).status, source: 'facts/routing.yaml (simulated)' } }]),
);
// `local` holds the claims written for this site that are not in the lead's register yet (src/data/local-facts.json). They have the same shape
// and go through the same guard, so a production build stops on any of them that is not verified.
export const dataset = { ...loadFacts(), route: routeFacts, local: localFacts };

export function fact(path: string) {
  return resolveForRender(path, { data: dataset });
}

// Route options for the enquiry form. Values are the keys in facts/routing.yaml.
export const ROUTE_OPTIONS: [string, string][] = [
  ['cass-general', 'Not sure yet'],
  ...SERVICE_IDS.map((id) => [id, String(fact(`cass.directory.services.${id}.name`).value)] as [string, string]),
  ['holiday-club', 'Holiday club'],
  ['recruitment', 'Working with us'],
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

// Badges for the lanyard rail. Placeholders only: no real names, no photographs. Every contact link comes from a fact, so a
// production build stops while any of them is unverified. The manager name is a fact that is missing, so it shows a gap.
export function staffBadges(): LanyardMember[] {
  return SERVICE_IDS.map((id, i) => {
    const service = String(fact(`cass.directory.services.${id}.name`).value);
    const manager = fact(`cass.directory.services.${id}.manager`);
    const email = fact(`route.${id}.inbox`);
    const phone = fact(`cass.directory.services.${id}.phone`);
    const links: NonNullable<LanyardMember['links']> = [{ label: 'Enquire', href: `/contact-us?service=${id}#enquire`, kind: 'enquire', route: id }];
    if (email.showValue) links.push({ label: 'Email', href: `mailto:${email.value}`, kind: 'email', route: id });
    if (phone.showValue) links.push({ label: 'Call', href: telHref(String(phone.value)), kind: 'phone', route: id });
    return {
      id,
      name: manager.showValue ? String(manager.value) : 'Name to be supplied',
      role: 'Service manager',
      team: service,
      bio: 'Introduction to be supplied by CASS.',
      footnote: 'Photo to be approved',
      org: String(fact('cass.name').value),
      links,
      tone: ((i % 4) + 1) as 1 | 2 | 3 | 4,
    };
  });
}

// The services whose "offers" fact mentions a kind of childcare, for example /breakfast/i. Names and the match both come from the register.
export function servicesOffering(pattern: RegExp) {
  return SERVICE_IDS.filter((id) => (fact(`cass.directory.services.${id}.offers`).value as string[]).some((o) => pattern.test(o))).map((id) => ({ id, name: String(fact(`cass.directory.services.${id}.name`).value) }));
}
