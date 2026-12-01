// The wedding service menu: a starter childcare experience, options that can be added for each event, and
// suggested collections. Owned by the Wedding Crèche builder. All wording is proposed, awaiting Lesley's approval.
//
// Prices: Lesley's price list is private and this repository is public, so no figure is ever written here.
// Every item shows an editable placeholder (PRICE_PLACEHOLDER). Real prices can be supplied at build time through
// two environment variables set privately in the hosting settings, never in a file in this repository:
//   WCS_PRICES_PUBLISHED=true                 only once Lesley has approved showing prices
//   WCS_PRICE_LIST={"starter":"from …","teepee":"…","ceremony":"…"}   display strings keyed by the ids below
// Without both, every price shows the placeholder. See docs/MENU-AND-PRICES.md.
export const PRICE_PLACEHOLDER = 'Price to follow';
export function priceList(env: Record<string, string | undefined> = process.env): Record<string, string> {
  if (env.WCS_PRICES_PUBLISHED !== 'true' || !env.WCS_PRICE_LIST) return {};
  try {
    const parsed = JSON.parse(env.WCS_PRICE_LIST);
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === 'string' && v.trim()).map(([k, v]) => [k, String(v).trim()]));
  } catch { throw new Error('WCS_PRICE_LIST is not valid JSON. Expected {"item-id": "display price"}.'); }
}
const PRICES = priceList();
export const PRICES_PUBLISHED = Object.keys(PRICES).length > 0;

export type MenuItem = { id: string; name: string; description: string };

// The menu, rebuilt from Lesley's 2026 events price list (relayed 1 Dec 2026) and nothing else. No figures are kept
// here: each price shows the placeholder until approved figures are supplied privately (see the note above).
// Item ids for WCS_PRICE_LIST: starter, practitioners, teepee, party-bags, equipment.

// The starter package. Its proposed name ("The Little Guest Experience") comes from the facts register.
export const STARTER: MenuItem = {
  id: 'starter', name: 'Starter package',
  description: 'A daytime session of two and a half hours, with two of our team, for up to six children. It includes a range of play equipment, toys, games and resources.',
};

// Options that can be added to suit the event.
export const OPTIONS: MenuItem[] = [
  { id: 'practitioners', name: 'Additional childcare practitioners', description: 'Charged by the hour, with a day rate until 7pm and an evening rate from 7pm.' },
  { id: 'teepee', name: 'Teepee hire', description: 'Each teepee comes dressed, with cushions and bunting or fairy lights. Priced per teepee, per day or session.' },
  { id: 'party-bags', name: 'Party bags', description: 'A memento for younger guests. Priced per bag.' },
  { id: 'equipment', name: 'Additional toys, games and equipment', description: 'Including inflatables and ball pools, on request.' },
];

/** What to show for an item's price: the approved figure if one was supplied privately at build time, otherwise the placeholder. */
export const priceLabel = (item: { id: string }, prices: Record<string, string> = PRICES) => prices[item.id] ?? PRICE_PLACEHOLDER;
