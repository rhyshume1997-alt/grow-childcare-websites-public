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

export const STARTER: MenuItem = {
  id: 'starter', name: 'The Little Guest Experience',
  description: 'A crèche at the venue, set up before the guests arrive. Our team looks after the children through the parts of the day you choose.',
};

export const OPTIONS: MenuItem[] = [
  { id: 'practitioners', name: 'Additional childcare practitioners', description: 'More of the team, when there are more children or younger ones.' },
  { id: 'hours', name: 'Extended childcare hours', description: 'From an early start to the last dance.' },
  { id: 'teepee', name: 'Teepee hire', description: 'A cosy corner for quiet play and sleepy heads.' },
  { id: 'party-bags', name: 'Party bags', description: 'A little something for each child to take home.' },
  { id: 'play', name: 'Toys, games and play equipment', description: 'Chosen for the ages coming and the space at the venue.' },
  { id: 'other', name: 'Something for your event', description: "Anything particular to the day. Ask, and we’ll see what we can do." },
];

// Suggested ways to put it together: three levels in the bronze, silver and gold style Lesley asked for (30 Nov),
// each with a name from the day. Each is a starting point and is always tailored. The tier labels are data: change
// or remove them here.
export const COLLECTIONS: { id: string; tier: string; name: string; when: string; includes: string[] }[] = [
  { id: 'ceremony', tier: 'Bronze', name: 'The Ceremony', when: 'For the vows and the photographs', includes: ['The Little Guest Experience', 'Toys, games and play equipment'] },
  { id: 'celebration', tier: 'Silver', name: 'The Celebration', when: 'From the ceremony through the speeches', includes: ['The Little Guest Experience', 'Toys, games and play equipment', 'Party bags'] },
  { id: 'last-dance', tier: 'Gold', name: 'The Last Dance', when: 'From the first hello to the evening', includes: ['The Little Guest Experience', 'Extended childcare hours', 'Teepee hire', 'Party bags'] },
];

/** What to show for an item's price: the approved figure if one was supplied privately at build time, otherwise the placeholder. */
export const priceLabel = (item: { id: string }, prices: Record<string, string> = PRICES) => prices[item.id] ?? PRICE_PLACEHOLDER;
