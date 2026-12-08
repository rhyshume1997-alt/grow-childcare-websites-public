// The five moments of the day on the seating board, each with the card that opens when it's chosen.
// Rhys, 8 Dec: the same facts, written in a more conversational, flowing style with fewer full stops (the earlier wording is in
// git history at 8dcec99). Operational details still come from the facts register (the third item in a row is a fact path).
// Illustrative guests. A trailing "*" marks someone bringing little guests (shown as a small blush mark).
export const TABLES: { num: string; name: string; guests: string[] }[] = [
  { num: 'Table one', name: 'Rowan', guests: ['Morag Sinclair', 'Ewan Sinclair*', 'Kirsty Doyle', 'Ruaridh Doyle', 'Annie Baird'] },
  { num: 'Table two', name: 'Heather', guests: ['Fiona Grant*', 'Callum Grant', 'Iona McLeish', 'Sandy McLeish', 'Rhona Kerr'] },
  { num: 'Table three', name: 'Bluebell', guests: ['Catriona Bell', 'Hamish Bell', 'Lorna Fyfe*', 'Graeme Fyfe', 'Shona Muir'] },
  { num: 'Table four', name: 'Thistle', guests: ['Eilidh Ross', 'Murray Ross', 'Gemma Laird', 'Craig Laird*', 'Ailsa Main'] },
  { num: 'Table five', name: 'Primrose', guests: ['Mhairi Shaw*', 'Ross Shaw', 'Elspeth Hay', 'Fraser Hay', 'Kate Orr'] },
  { num: 'Table six', name: 'Juniper', guests: ['Isobel Reid', 'Alasdair Reid', 'Nicola Young*', 'Gary Young', 'Jean Low'] },
  { num: 'Table seven', name: 'Bramble', guests: ['Kirsten Watt', 'Euan Watt', 'Sorcha Lyle', 'Kenny Lyle', 'Marion Pate*'] },
  { num: 'Table eight', name: 'Foxglove', guests: ['Lynsey Hart*', 'Steven Hart', 'Bridget Coull', 'Peter Coull', 'Moira Dunn'] },
];

export type Moment = { id: string; name: string; hint: string; lede: string; rows: ([string, string] | [string, string, string])[] };

export const MOMENTS: Moment[] = [
  {
    id: 'ceremony', name: 'The ceremony', hint: 'The vows, then confetti',
    lede: 'Some couples love having the children in the room for the vows and others would rather a hush, both are lovely and we’ll plan whichever suits your day.',
    rows: [
      ['The little guests', 'They can join in for the aisle and the confetti and then come back to us, or settle in with us before it all starts.'],
      ['The grown-ups', 'Parents get to watch the vows without one eye on the door.'],
      ['How we plan it', 'We agree who comes in, when and where they sit with whoever is organising the wedding.'],
    ],
  },
  {
    id: 'reception', name: 'Drinks and photos', hint: 'Catching up outside',
    lede: 'Photos can take a while and little legs get restless, so we keep the children busy while the grown-ups catch up.',
    rows: [
      ['The little guests', 'Games and play close by, and a hand to hold for any family photos.'],
      ['The grown-ups', 'The photographer gets the family shots without a search party.'],
      ['How we plan it', 'We check the photo list and the timings so we know exactly where to be and when.'],
    ],
  },
  {
    id: 'breakfast', name: 'The wedding breakfast', hint: 'Dinner is served',
    lede: 'A long meal is a lot to ask of a four-year-old, so the children can eat with us or sit at a table of their own with one of us beside them.',
    rows: [
      ['The little guests', 'A relaxed meal at their own pace and then off to play.'],
      ['The grown-ups', 'Every course enjoyed in peace.'],
      ['How we plan it', 'Meals and dietary needs:', 'wedding_creche.meals_and_dietary'],
      ['A table of their own', 'Whether it’s offered and what it includes:', 'wedding_creche.little_guests_table'],
    ],
  },
  {
    id: 'speeches', name: 'The speeches', hint: 'Stories and toasts',
    lede: 'Someone has been practising their speech for weeks and we’ll make sure they get to finish the story.',
    rows: [
      ['The little guests', 'Something calm with us like stories, with the option to come back in for the toast.'],
      ['The grown-ups', 'The speeches heard in peace.'],
      ['How we plan it', 'We follow the order of the day so the children are settled before the first speaker stands up.'],
    ],
  },
  {
    id: 'evening', name: 'The evening', hint: 'The first dance and the ceilidh',
    lede: 'They’ll want to see the first dance, and after that there’s a cosy space to wind down while the ceilidh carries on.',
    rows: [
      ['The little guests', 'A quieter room and a familiar face, so little ones can rest and older ones can relax.'],
      ['The grown-ups', 'Parents stay for the dancing and collect their children whenever they’re ready.'],
      ['How we plan it', 'Finish times and evening care:', 'wedding_creche.evening_care'],
    ],
  },
];
