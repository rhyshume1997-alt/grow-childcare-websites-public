// The services Grow connects to. THE only place a service is defined.
// Adding a service: add one object here (and its site to @grow/config). The growth illustration, the hero routes,
// the service cards, the footer and the enquiry route chooser all read this list, so nothing else needs editing.
//
// `motif` (the plant it draws) and `look` (how its section is presented) give each service its own look on Grow.
// A new service needs only a motif ('leaf' or 'blossom'). Leave `look` out and it alternates light and dark bands.
// Everything about a section's presentation is in its `look` object, in this file, and nowhere else. To restyle one
// section (for example if a sister site's own identity changes), edit that one object. Grow keeps its own five colours.
// Copy in `summary` is DRAFT and needs the client's approval (see COPY-REVIEW.md).
import { getSite } from '@grow/config';

// What each `look` field means (all of them are optional):
//   band     'light' (chalk) or 'dark' (deep evergreen, chalk type)
//   frame    'ledger' (a square window with a double rule) or 'arch' (an arched window)
//   side     'left' or 'right': which side the picture window sits on, on wide screens
//   heading  'roman' or 'italic'
export const DEFAULT_LOOKS = [
  { band: 'light', frame: 'ledger', side: 'left', heading: 'roman' },
  { band: 'dark', frame: 'arch', side: 'right', heading: 'italic' },
];
// A service with no `look` alternates the two defaults, so a third service is light again, a fourth dark, and so on.
export const lookFor = (index, look = {}) => ({ ...DEFAULT_LOOKS[index % DEFAULT_LOOKS.length], ...look });

const RAW = [
  {
    key: 'cass',
    siteKey: 'cass',
    routeKey: 'cass', // key in facts/routing.yaml
    motif: 'leaf', // botanical motif drawn for this service: broad leaves
    look: { band: 'light', frame: 'ledger', side: 'left', heading: 'roman' }, // A proposal. The CASS builder owns CASS's real identity
    label: 'After school care in Clarkston', // wording to be confirmed (builder brief)
    summary: 'After school care and a holiday club for primary school children, run by the team at Clarkston After School Service.',
    linkLabel: 'Visit the after school care website',
    enquiryNudge: 'The Clarkston After School Service team can help with places and prices. You can go to their website, or send your message here and we will pass it on.',
  },
  {
    key: 'wedding',
    siteKey: 'wedding-creche',
    routeKey: 'wedding',
    motif: 'blossom', // slender leaves and blossoms
    look: { band: 'dark', frame: 'arch', side: 'right', heading: 'italic' }, // A proposal. The Wedding Crèche builder owns its real identity
    label: 'Childcare for weddings and events',
    summary: 'Childcare for weddings and events, so everyone can enjoy the day. Wedding Crèche Scotland looks after the details.',
    linkLabel: 'Visit the weddings and events website',
    enquiryNudge: 'Wedding Crèche Scotland handles weddings and events. Their website address is still to be confirmed, so send your message here for now.',
  },
];

export const SERVICES = RAW.map((s, index) => {
  const site = getSite(s.siteKey);
  const pending = site.originStatus === 'missing'; // domain not confirmed: no outbound link yet
  return {
    ...s,
    index,
    look: lookFor(index, s.look),
    name: site.name,
    href: pending ? null : site.origin + '/',
    pending,
    // Where the visible link goes today. A pending service points at its on-page explanation, never at a dead link.
    routeHref: pending ? `/our-services#${s.key}` : site.origin + '/',
    photo: null, // approved photography path goes here once supplied. null renders a clearly marked placeholder.
  };
});

export const ROUTE_OPTIONS = [['grow-general', 'A general question'], ...SERVICES.map((s) => [s.routeKey, s.label])];
export const NUDGES = Object.fromEntries(SERVICES.map((s) => [s.routeKey, { text: s.enquiryNudge, href: s.href, linkLabel: s.linkLabel }]));
