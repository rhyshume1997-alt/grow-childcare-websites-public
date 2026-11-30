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

// Each business's own colours, used only inside its own section and on its own branch. They come from the owner's
// instruction to give each business a distinct identity, using the colours the sister builders have proposed (CASS: linen,
// light fern, olive, terracotta and deep forest; Wedding Crèche Scotland: ivory, blush, muted rose and cocoa). They are
// PROPOSALS that the sister builders own, not approved brand colours. Rules for use:
//   - `accent` (terracotta, rose) is decoration only (rules, fills, line work), never text. Contrast is too low for reading.
//   - Small text uses `muted` or `accentText`, the darker shades of the same hues, measured at 4.5:1 or better on `band`.
//   - `ink`, `ink2` and `wash` colour that business's branch on the page-length plant.
export const PALETTES = {
  earth: { band: '#f5f1e7', window: '#dde3cb', rule: '#6c805b', strong: '#263f35', text: '#1f2d27', muted: '#4c5f3c', accent: '#b87560', accentText: '#8a4a37', paper: '#fbf9f4', ink: '#6c805b', ink2: '#8c9e78', wash: '#eef1e2' },
  stationery: { band: '#f9f4ec', window: '#e9c9bc', rule: '#c99f8a', strong: '#493b35', text: '#493b35', muted: '#6e5d55', accent: '#c99f8a', accentText: '#8a5745', paper: '#fffcf8', ink: '#a9806c', ink2: '#c99f8a', wash: '#f7e6de' },
};

// What each `look` field means (all of them are optional):
//   palette  'earth' or 'stationery' (a key of PALETTES above)
//   band     'light' or 'dark'. Both of today's sections are light (their own palette is the band colour)
//   frame    'ledger' (a square window with a double rule) or 'arch' (an arched window)
//   side     'left' or 'right': which side the picture window sits on, on wide screens
//   heading  'roman' or 'italic'
export const DEFAULT_LOOKS = [
  { palette: 'earth', band: 'light', frame: 'ledger', side: 'left', heading: 'roman' },
  { palette: 'stationery', band: 'light', frame: 'arch', side: 'right', heading: 'italic' },
];
// A service with no `look` alternates the two defaults, so a third service is light again, a fourth dark, and so on.
export const lookFor = (index, look = {}) => ({ ...DEFAULT_LOOKS[index % DEFAULT_LOOKS.length], ...look });

// Values shown in the hero plant. PROPOSED WORDING from the owner's design notes, not client approved. Words such as
// "professionalism" and "experience" are claims: registration, qualifications, insurance and professional standing need
// verifying before anything is published (see FACTS-NEEDED.md). Shared values sit on the roots and the shared stem; each
// business's own values sit on its own branch (`values` below).
export const SHARED_VALUES = ['care', 'trust', 'safety', 'professionalism', 'experience'];

// Where a business's links go. ONE rule, used by every cross-site link on Grow (hero names, branch labels, buttons, the
// footer and the About page), so they always agree.
//   preview (default, while the site is in development): the protected preview websites the owner approved. They are behind
//     Vercel Authentication, so only people who are signed in can open them.
//   production (set GROW_LINKS=production for launch): the business's own domain from @grow/config, and only once that
//     domain is VERIFIED. The build stops if it is not. A business with no confirmed domain falls back to the enquiry.
// A business whose production domain is not confirmed (Wedding Crèche Scotland) keeps `unconfirmed: true`, which shows an
// "Address unconfirmed" flag next to its link until it is.
export const LINKS_MODE = globalThis.process?.env?.GROW_LINKS === 'production' ? 'production' : 'preview';
export const PREVIEW_ADDRESSES = { cass: 'https://gcw-cass-preview.vercel.app', 'wedding-creche': 'https://gcw-wedding-preview.vercel.app' };
export function destinationFor(siteKey, routeKey, mode = LINKS_MODE) {
  const site = getSite(siteKey), unconfirmed = site.originStatus === 'missing';
  if (mode === 'production') {
    if (unconfirmed) return { href: `/contact?topic=${routeKey}#enquire`, kind: 'enquiry', unconfirmed: true };
    if (site.originStatus !== 'verified') throw new Error(`GROW_LINKS=production needs a verified domain for ${site.name} (it is "${site.originStatus}").`);
    return { href: site.origin + '/', kind: 'production', unconfirmed: false };
  }
  const base = PREVIEW_ADDRESSES[siteKey];
  if (!base) return { href: `/contact?topic=${routeKey}#enquire`, kind: 'enquiry', unconfirmed: true };
  return { href: base + '/', kind: 'preview', unconfirmed };
}

const RAW = [
  {
    key: 'cass',
    siteKey: 'cass',
    routeKey: 'cass', // key in facts/routing.yaml
    motif: 'leaf', // botanical motif drawn for this service: broad leaves
    values: ['fun', 'friendship', 'confidence', 'play', 'belonging', 'familiar faces'], // proposed wording
    look: { palette: 'earth', band: 'light', frame: 'ledger', side: 'left', heading: 'roman' }, // A proposal. The CASS builder owns CASS's real identity
    label: 'After school care in Clarkston', // wording to be confirmed (builder brief)
    summary: 'After school care and a holiday club for primary school children. Their own website has the details, and the team can tell you about a place for your little one.',
    linkLabel: 'Visit the after school care website',
    enquiryNudge: 'The Clarkston After School Service team can help with places and prices. You can go to their website, or send your message here and we will pass it on.',
  },
  {
    key: 'wedding',
    siteKey: 'wedding-creche',
    routeKey: 'wedding',
    motif: 'blossom', // slender leaves and blossoms
    values: ['inclusion', 'reassurance', 'flexibility', 'celebration', 'personal care', 'peace of mind'], // proposed wording
    look: { palette: 'stationery', band: 'light', frame: 'arch', side: 'right', heading: 'italic' }, // A proposal. The Wedding Crèche builder owns its real identity
    label: 'Childcare for weddings and events',
    summary: 'Childcare for weddings and events, so the grown ups can relax and enjoy the day. Wedding Crèche Scotland looks after the little guests.',
    linkLabel: 'Visit the weddings and events website',
    enquiryNudge: 'Wedding Crèche Scotland handles weddings and events. Their website address is still to be confirmed, so send your message here for now.',
  },
];

export const SERVICES = RAW.map((s, index) => {
  const site = getSite(s.siteKey);
  const dest = destinationFor(s.siteKey, s.routeKey);
  return {
    ...s,
    index,
    look: lookFor(index, s.look),
    palette: PALETTES[lookFor(index, s.look).palette] ?? PALETTES.earth,
    name: site.name,
    dest,
    href: dest.href,
    pending: dest.unconfirmed, // production address not confirmed: flagged everywhere it is linked
    routeHref: dest.href,
    // The printed link on the branch, and every other link to this business, use `dest`.
    branchLink: { href: dest.href, text: 'Visit their website', unconfirmed: dest.unconfirmed, kind: dest.kind },
    photo: null, // approved photography path goes here once supplied. null renders a clearly marked placeholder.
  };
});

export const ROUTE_OPTIONS = [['grow-general', 'A general question'], ...SERVICES.map((s) => [s.routeKey, s.label])];
export const NUDGES = Object.fromEntries(SERVICES.map((s) => [s.routeKey, { text: s.enquiryNudge, href: s.href, linkLabel: s.linkLabel }]));
