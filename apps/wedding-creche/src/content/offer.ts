// The dual offer (Rhys, 13 Dec 2026): wedding nannies for one family's children and the on-site crèche for the whole guest list,
// with three proposed tiers and five proposed guarantees. Owned by the Wedding Crèche builder.
//
// Everything in this file is PROPOSED: Lesley has not signed it off. Each piece renders with a visible "Proposed" badge
// (src/components/Proposed.astro) until it is confirmed, and every fact it needs is listed in FACTS-NEEDED.md.
// What is NOT here, on purpose: prices (this repository is public; figures stay in the private price setting, see
// src/data/menu.ts), competitor names, and any claim not already in Lesley's own copy (src/content/one.ts).
// The facts used below are hers: up to 32 children, 3 months to 12 years, a registered crèche, babysitting as a separate,
// unregistered service, children close by and available, parents always knowing where to find them.

export type CareKey = 'wedding-nanny' | 'wedding-creche' | 'evening-babysitting' | 'wedding-both';
export type Faq = { id: string; q: string; a: string; link?: { href: string; text: string } };

// The home page's opening. The headline is the facts register's core message (wedding_creche.core_message, status proposed);
// Rhys's own first line stays above it.
export const HERO = {
  h1: 'Every little guest deserves a place.',
  lead: 'Wedding nannies and on-site childcare at your venue, so the children stay part of the celebration while everyone relaxes.',
};

// The enquiry form's "Which kind of care?" options. The keys travel in ?service= from the service pages' buttons.
export const CARE_OPTIONS: [CareKey, string][] = [
  ['wedding-nanny', 'A dedicated wedding nanny (1 to 3 children)'],
  ['wedding-creche', 'The on-site wedding crèche (4 or more children)'],
  ['evening-babysitting', 'Evening babysitting at the venue or hotel'],
  ['wedding-both', 'A mix of these, or not sure yet'],
];
export const isCareKey = (v: string | null | undefined): v is CareKey => CARE_OPTIONS.some(([k]) => k === v);

// The home page's "Choose your care": two place cards and a quiet third link.
export const CHOOSE = {
  title: 'Choose your care',
  intro: 'Two ways to look after the little guests. Both can be shaped around your day.',
  paths: [
    { key: 'wedding-nanny' as CareKey, for: 'For 1 to 3 children', name: 'Dedicated wedding nannies', text: 'One of our team with your own children, from the morning to the last dance.', href: '/wedding-nannies', cta: 'Wedding nannies' },
    { key: 'wedding-creche' as CareKey, for: 'For 4 or more children', name: 'The on-site wedding crèche', text: 'A warm, open-door children’s room at the venue, for every little guest on the list.', href: '/wedding-creche', cta: 'The wedding crèche' },
  ],
  evening: { text: 'Need babysitting in the evening, at the venue or your hotel?', href: '/evening-babysitting', cta: 'Evening babysitting' },
};

// The five guarantees: what each promises, in a line, and the worry it answers.
export const GUARANTEES_TITLE = 'Five promises, on every booking';
export const GUARANTEES_INTRO = 'The things parents worry about, taken care of before the day.';
export const GUARANTEES = [
  { id: 'familiar-face', name: 'A familiar face', text: 'A short video call or hello video from your nanny before the wedding, so the children know who they’ll be with.' },
  { id: 'rsvp-flex', name: 'RSVP flex', text: 'Book early for the children you know about. If more say yes, we scale up with no rebooking fee.' },
  { id: 'photo-safe', name: 'Photo-safe setup', text: 'Smart, neutral clothes and a calm setup of wooden toys, linen cushions and tidy crafts that sit well in the photographs.' },
  { id: 'venue-sorted', name: 'Venue sorted', text: 'We speak to your venue coordinator ahead of the day about the room, the timings and the practical details.' },
  { id: 'peace-of-mind', name: 'Peace of mind', text: 'Optional calm text updates during the meal and the evening, if you’d like them.' },
] as const;
export type GuaranteeId = (typeof GUARANTEES)[number]['id'];

// The three tiers. Names, lengths and who each is for; no figures (see the note at the top).
export type Tier = { id: string; key: CareKey; name: string; tag?: string; for: string; options: string[]; includes: string[]; href: string };
export const TIERS_TITLE = 'Three ways we can help';
export const TIERS_INTRO = 'All-inclusive packages, so the price you’re quoted is the price you pay. Each one is shaped around your day.';
export const TIERS: Tier[] = [
  {
    id: 'nanny', key: 'wedding-nanny', name: 'Dedicated wedding nanny', for: 'For 1 to 3 children: your own little ones, the flower girls and page boys, or a family staying at the venue.',
    options: ['Evening care, about 4 hours', 'Essential day, about 6 hours', 'Full wedding day, 10 to 12 hours'],
    includes: ['A hello video or call before the day', 'A bag of toys and activities chosen for the children'],
    href: '/wedding-nannies',
  },
  {
    id: 'suite', key: 'wedding-creche', name: 'The Little Guest Experience', tag: 'The wedding crèche', for: 'For 4 or more children: an open-door children’s room at the venue, run by our team, for up to 32 children aged 3 months to 12 years.',
    options: ['Signature suite, 5 hours', 'Full day and evening wind-down, 8 hours'],
    includes: ['A calm, neutral setup of wooden toys and crafts', 'Keepsake activity bags', 'We speak to your venue ahead of the day', 'RSVP flex as numbers change'],
    href: '/wedding-creche',
  },
  {
    id: 'estate', key: 'wedding-both', name: 'Estate weekend and guest care', tag: 'Bespoke', for: 'For weddings over a weekend at a castle, estate or hotel: the crèche in the day and nannies in the evening.',
    options: ['Shaped around your weekend'],
    includes: ['The daytime crèche', 'Evening babysitting in guests’ rooms', 'A page you can share with your guests'],
    href: '/evening-babysitting',
  },
];

// The three service pages. Each has its own words, then the shared tiers and promises.
export type ServicePage = {
  key: CareKey; path: string; title: string; description: string; h1: string; lede: string;
  scenariosTitle: string; scenarios: { title: string; text: string }[];
  promises: GuaranteeId[]; tier: string; note?: { title: string; text: string[] }; facts?: { title: string; items: { term: string; text: string }[] };
};
export const SERVICE_PAGES: ServicePage[] = [
  {
    key: 'wedding-nanny', path: '/wedding-nannies',
    title: 'Wedding Nannies in Scotland | Wedding Crèche Scotland',
    description: 'A dedicated wedding nanny for 1 to 3 children: your own little ones, the bridal party children or a travelling family, from the morning to the evening.',
    h1: 'Dedicated wedding nannies in Scotland',
    lede: 'One of our team looking after your own children, so they can be part of the day and you can enjoy it.',
    scenariosTitle: 'Who it’s for',
    scenarios: [
      { title: 'Getting married with your own baby or toddler', text: 'Someone you trust with your little one while you say your vows, have your photographs taken and dance.' },
      { title: 'Flower girls and page boys', text: 'Someone to look after the bridal party children between the ceremony, the photographs and the meal.' },
      { title: 'Travelling wedding guests', text: 'A family staying at the venue or a hotel nearby, who’d like a hand during the day or the evening.' },
    ],
    promises: ['familiar-face', 'rsvp-flex'], tier: 'nanny',
    facts: { title: 'Good to know', items: [
      { term: 'Is it registered?', text: 'Babysitting is a separate service from the crèche and isn’t a registered service. It’s provided by registered professionals, so the care is to the highest standard.' },
      { term: 'More children than you thought?', text: 'If more families say yes, the booking can grow into the on-site crèche.' },
    ] },
  },
  {
    key: 'wedding-creche', path: '/wedding-creche',
    title: 'On-site Wedding Crèche in Scotland | Wedding Crèche Scotland',
    description: 'An on-site wedding crèche and children’s room at your venue, run by our team, for up to 32 children aged 3 months to 12 years.',
    h1: 'On-site wedding crèche and children’s suite',
    lede: 'A warm, open-door children’s room, set up at your venue by our team. The children stay close by for the photographs, the hugs and the dancing.',
    scenariosTitle: 'How it works on the day',
    scenarios: [
      { title: 'A space of their own', text: 'We set up a room at the venue where the crèche will be held, ready before the guests arrive.' },
      { title: 'Open door, close by', text: 'The children are close by and available while being kept entertained, and parents know where to find them at any time.' },
      { title: 'Calm and photo-safe', text: 'Wooden toys, crafts and linen cushions in neutral colours, and our team in smart, neutral clothes.' },
      { title: 'A quieter evening corner', text: 'Somewhere cosy for the little ones to wind down as the evening goes on.' },
    ],
    promises: ['photo-safe', 'venue-sorted'], tier: 'suite',
    facts: { title: 'Good to know', items: [
      { term: 'A registered crèche', text: 'We can care for up to 32 children aged 3 months to 12 years in a crèche setting at the venue. We are a professionally registered service, registration number CS2026000473.' },
      { term: 'Ages and staffing', text: 'How many of us depends on the children’s ages and what each of them needs. It’s worked out for each event and set out in your plan.' },
      { term: 'Room, meals and timings', text: 'The room, meals and finishing times are agreed with you and your venue ahead of the day. Just ask us.' },
    ] },
  },
  {
    key: 'evening-babysitting', path: '/evening-babysitting',
    title: 'Evening Wedding Babysitting | Wedding Crèche Scotland',
    description: 'Evening babysitting at castle, estate and hotel weddings in Scotland, so the little ones can sleep while the grown-ups enjoy the ceilidh.',
    h1: 'Evening wedding babysitting at your venue or hotel',
    lede: 'Little ones often tire around seven, just as the band starts. We look after them at the venue or in your room, so you can stay for the ceilidh.',
    scenariosTitle: 'When it helps',
    scenarios: [
      { title: 'Castle, estate and hotel weddings', text: 'When families are staying over and the party goes on late.' },
      { title: 'After the speeches', text: 'Bath, pyjamas and bed, with someone calm and kind who the children have met.' },
      { title: 'Alongside the crèche', text: 'The daytime crèche can hand over to evening babysitting as the celebration goes on.' },
    ],
    promises: ['familiar-face', 'peace-of-mind'], tier: 'estate',
    note: { title: 'Share with your wedding guests', text: [
      'Getting married? You could put a link to this page on your wedding website, so families travelling to your wedding can ask about evening babysitting themselves.',
      'Guests: childcare at a wedding is always agreed with the couple or the venue, so we’ll check with them first.',
    ] },
  },
];
export const servicePage = (key: CareKey) => SERVICE_PAGES.find((p) => p.key === key)!;

// Questions for Our childcare: choosing the right care. Answers use only Lesley's own facts; anything not yet known says "Just ask us".
export const CHOOSING_FAQ: Faq[] = [
  { id: 'nanny-or-creche-difference', q: 'What’s the difference between a wedding nanny and the on-site crèche?', a: 'A wedding nanny is one of our team looking after one family’s children, usually 1 to 3 of them. The crèche is a registered children’s room at the venue for up to 32 children aged 3 months to 12 years, run by our team. Babysitting isn’t a registered service.' },
  { id: 'photos', q: 'Can parents check in, or bring the children for the photographs?', a: 'Yes. The children are close by and available while being kept entertained, and parents know where to find them at any time.' },
  { id: 'rsvp', q: 'What if we don’t know how many children are coming until the RSVPs are back?', a: 'Rough numbers are fine to start. We’re proposing RSVP flex: book for the children you know about, and scale up with no rebooking fee if more say yes.' },
  { id: 'guests-direct', q: 'Can our guests book evening babysitting themselves?', a: 'Guests are welcome to ask. Childcare at a wedding is always agreed with the couple or the venue, so we check with them first.', link: { href: '/evening-babysitting', text: 'About evening babysitting' } },
  { id: 'venue', q: 'Do you speak to our venue?', a: 'Yes. We work to the order of the day and alongside the venue and the other suppliers. The room, timings and practical details are agreed ahead of the day.' },
  { id: 'checks', q: 'How are ages, staffing, meals and checks handled?', a: 'We look after children aged 3 months to 12 years. All of our childcare practitioners are registered with the Scottish Social Services Council (SSSC), with references and enhanced disclosure checks. Staffing depends on the children’s ages and needs and is set out in your plan. Meals and dietary needs are talked through with each family directly.' },
];

// The badge text and its note. One wording, everywhere.
export const PROPOSED_LABEL = 'Proposed';
export const PROPOSED_NOTE = 'Proposed for Lesley to approve. Not yet confirmed.';
