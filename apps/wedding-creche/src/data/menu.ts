// The wedding service menu: a starter childcare experience, options that can be added for each event, and
// suggested collections. Owned by the Wedding Crèche builder. All wording is proposed, awaiting Lesley's approval.
//
// Prices: the client has given indicative charges, but no public pricing is approved. Every `price` below is
// deliberately null, and nothing is shown while PRICES_PUBLISHED is false. When Lesley approves public prices,
// enter them here (as display strings, e.g. "from £…") and set PRICES_PUBLISHED to true. Don't commit
// unapproved figures: this repository is public.
export const PRICES_PUBLISHED = false;

export type MenuItem = { id: string; name: string; description: string; price: string | null };

export const STARTER: MenuItem = {
  id: 'starter', name: 'The Little Guest Experience',
  description: 'A crèche at the venue, set up before the guests arrive. Our team looks after the children through the parts of the day you choose.',
  price: null,
};

export const OPTIONS: MenuItem[] = [
  { id: 'practitioners', name: 'Additional childcare practitioners', description: 'More of the team, when there are more children or younger ones.', price: null },
  { id: 'hours', name: 'Extended childcare hours', description: 'From an early start to the last dance.', price: null },
  { id: 'teepee', name: 'Teepee hire', description: 'A cosy corner for quiet play and sleepy heads.', price: null },
  { id: 'party-bags', name: 'Party bags', description: 'A little something for each child to take home.', price: null },
  { id: 'play', name: 'Toys, games and play equipment', description: 'Chosen for the ages coming and the space at the venue.', price: null },
  { id: 'other', name: 'Something for your event', description: "Anything particular to the day. Ask, and we'll see what we can do.", price: null },
];

// Suggested ways to put it together. Shaped by the day, not ranked like packages, and always tailored.
export const COLLECTIONS: { id: string; name: string; when: string; includes: string[] }[] = [
  { id: 'ceremony', name: 'The Ceremony', when: 'For the vows and the photographs', includes: ['The Little Guest Experience', 'Toys, games and play equipment'] },
  { id: 'celebration', name: 'The Celebration', when: 'From the ceremony through the speeches', includes: ['The Little Guest Experience', 'Toys, games and play equipment', 'Party bags'] },
  { id: 'last-dance', name: 'The Last Dance', when: 'From the first hello to the evening', includes: ['The Little Guest Experience', 'Extended childcare hours', 'Teepee hire', 'Party bags'] },
];

export const priceLabel = (item: { price: string | null }) => (PRICES_PUBLISHED && item.price ? item.price : 'Priced for your event');
