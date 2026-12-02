// Shared words for the review versions. Plain and Mix render everything from here, so a wording change is made once.
// The wording matches the Designed pages. Facts are never written here: a part like { fact: 'path' } renders through
// <Fact> (the register) and { pending: 'path' } through <PendingFact>, so every fact keeps its flag and its one source.
// Links are written without a version (/our-childcare#costs) and <Rich> keeps them in the version being viewed.

export type Part =
  | string
  | { fact: string; placeholder?: string }
  | { pending: string; placeholder?: string }
  | { link: string; text: string }
  | { family: 'grow' | 'cass' };
export type Rich = Part[];
export type Item = { title: string; text: Rich; verify?: string };
export type Faq = { id: string; q: string; a: Rich; verify?: string };

// Lesley, 30 Nov: the biggest message is that the service is tailored to each wedding or event.
export const HEADLINE = 'Childcare tailored to your wedding or event';
export const HEADLINE_VERIFY = 'Please approve this heading, or suggest your own.';
export const LEDE = "Whether you’re planning a wedding or joining the celebrations, we’ll plan the childcare around your day and each family.";
export const LEDE_VERIFY = 'Please approve this line, or suggest your own.';
export const REGISTER_NOTE = 'To be verified against the Care Inspectorate register before publishing.';

// What it is and what it covers, for the top of the Plain and Mix home pages.
export const AT_A_GLANCE: Item[] = [
  { title: 'Tailored to your day', text: ['Every wedding and event is different, and so is every family. We plan the childcare around yours: the moments, the children and the venue.'] },
  { title: 'A registered crèche', text: ['Care for ', { pending: 'wedding_creche.creche_capacity' }, ' aged ', { pending: 'wedding_creche.creche_age_range' }, ', in a crèche setting at the venue. Registration number ', { pending: 'wedding_creche.care_inspectorate_number' }, '.'] },
  { title: 'Babysitting, separately', text: ["One of our team with one family’s children. Babysitting is ", { pending: 'wedding_creche.babysitting_regulation' }, '.'] },
  { title: 'An enquiry is free', text: ["It doesn’t book anything, and there’s nothing to pay online. Once a plan is agreed, we invoice through Xero."] },
];

export const INTRO: Rich[] = [
  ['A wedding is better with the children there. The grown-ups also want to hear the vows, enjoy the meal and dance without checking the door.'],
  ["That’s where we come in. We set up a crèche at the venue and look after the little guests through the parts of the day that suit the celebration. They’re close by, they’re having fun, and they’re with people who look after children for a living."],
  ["No two celebrations are the same, so the childcare isn’t either. We plan it around yours: a crèche for several families, a babysitter for one, or something in between."],
];

export const ON_THE_DAY: Item[] = [
  { title: 'A space of their own', text: ['A crèche room at the venue, set up before the guests arrive.'] },
  { title: 'A team who know children', text: ["How many of us depends on the children’s ages and what each of them needs."] },
  { title: 'Plans that fit the timings', text: ['We work to the order of the day, not the other way round.'] },
  { title: 'Parents who can relax', text: ['The children are close by, and parents know where to find them.'] },
];

export const AUDIENCES_INTRO = "Couples aren’t the only ones who get in touch. If there will be children at the celebration, we’d like to hear from you.";
export const AUDIENCES: Item[] = [
  { title: 'Getting married', text: ["Tell us about the day and the children you’re inviting. We’ll plan the childcare around it."] },
  { title: 'Going as a guest', text: ['Bringing little ones to a wedding? Ask us. Childcare has to be agreed with whoever is organising the wedding, or with the venue, so we’ll check with them before anything is arranged.'], verify: "Please confirm how guests’ enquiries are handled, and whose agreement you need." },
  { title: 'Family helping out', text: ["Organising things for a son, daughter, sister or friend? We’re happy to talk it through with you, and with the couple too."] },
  { title: 'Planners and organisers', text: ['We work to the order of the day and alongside the other suppliers, and keep you in the loop.'] },
  { title: 'Venues', text: ["Asked about childcare by the couples you host? Let’s talk about how it could work at your venue."], verify: 'Please confirm whether you work with venues on an ongoing basis.' },
];

export const STEPS_SHORT: Item[] = [
  { title: 'Tell us about the celebration', text: ["The date, the venue and roughly how many children are coming. If you don’t know everything yet, that’s fine."] },
  { title: "We’ll be in touch", text: ["By phone or email, whichever suits you, to hear about the day and the little guests. If you’re a guest, we’ll check with whoever is organising the wedding first."], verify: "Please confirm how you’d like guests’ childcare enquiries handled." },
  { title: "You’ll get a plan", text: ['A clear plan for the day, with the moments, the team and the price.'] },
];

export const STEPS: Item[] = [
  { title: 'Tell us about the celebration', text: ['Our short form asks who you are, the date, the venue and a rough idea of the children coming. Not sure about some of it? Say so.'] },
  { title: "We’ll be in touch", text: ["By phone or email, whichever suits you, to talk about the day and the parts you’d like covered. If you’re a guest, we’ll check with whoever is organising the wedding first."], verify: "Please confirm how you’d like guests’ childcare enquiries handled." },
  { title: "You’ll get a plan", text: ['A clear written plan with the moments, the team and the price.'], verify: 'Please confirm whether the personalised childcare plan is complimentary.' },
  { title: 'We plan with the venue and families', text: ["Once it’s agreed, we’ll speak to the venue and to each family."] },
  { title: 'We look after the little guests', text: ['We arrive early, set up, welcome the children and hand them back to their grown-ups at the end.'] },
];

export const PROVIDE_INTRO = 'We bring the people, the plan and the play. The venue provides the room.';
export const PROVIDE: Item[] = [
  { title: 'A childcare team', text: ["How many of us depends on the children’s ages and what each of them needs. ", { pending: 'wedding_creche.staff_credentials' }, '.'] },
  { title: 'Someone in charge', text: [{ pending: 'wedding_creche.event_lead' }, '.'] },
  { title: 'A welcoming space', text: ['A crèche room at the venue, set up before the guests arrive.'] },
  { title: 'The moments that suit the day', text: ['The ceremony, the meal, the speeches, the evening. One part of the day or all of it.'] },
  { title: 'A table of their own', text: ["Whether it’s offered and what it includes: ", { fact: 'wedding_creche.little_guests_table', placeholder: 'to be confirmed' }] },
  { title: 'A plan with the venue', text: ['The room, the timings and the practical details, agreed with the venue coordinator.'] },
  { title: 'Each family, directly', text: ['Needs, allergies and routines are discussed with each family directly, never through this website.'] },
];

export const COMPARE_INTRO = "We offer two separate services, and we’ll help you choose. It depends on how many children are coming, their ages and how you’d like them looked after.";
export const CRECHE = {
  title: 'A wedding crèche',
  text: "A registered crèche: a space at the venue with our team, for several families’ children at once.",
  facts: [
    { label: 'How many', value: [{ pending: 'wedding_creche.creche_capacity' }] as Rich },
    { label: 'Ages', value: [{ pending: 'wedding_creche.creche_age_range' }, ', in a crèche setting'] as Rich },
    { label: 'Care Inspectorate', value: ['Registration number ', { pending: 'wedding_creche.care_inspectorate_number' }, '. To be verified against the Care Inspectorate register before publishing.'] as Rich, verify: "Please confirm the registration number and what it covers. We’ll check it against the Care Inspectorate register before publishing." },
    { label: 'Staffing', value: ["How many of us depends on the children’s ages and what each of them needs. ", { pending: 'wedding_creche.staffing_standards' }, ". It’s set out in your plan."] as Rich },
  ],
  fits: ['Several families are bringing children of different ages.', "You’d like a space at the venue set up for play and rest.", "You’d like the children to share the day together."],
};
export const BABYSITTING = {
  title: 'Individual babysitting',
  text: "One of our team looking after one family’s children, sometimes called a wedding nanny. For example, settling little ones in a hotel room while their parents enjoy the evening.",
  facts: [
    { label: 'Not registered', value: ['Babysitting is ', { pending: 'wedding_creche.babysitting_regulation' }, ". It isn’t part of the crèche, and isn’t covered by the crèche’s Care Inspectorate registration."] as Rich },
    { label: 'Who looks after them', value: [{ pending: 'wedding_creche.babysitting_team' }, '.'] as Rich },
  ],
  fits: ["You’re looking after one family’s children, often your own.", "You’d like one person with the children throughout.", 'The children are staying close to their parents, like in a room nearby.'],
};

// The service menu (rebuilt from the 2026 events price list). Facts render through PendingFact, flagged until approved.
export const MENU_INTRO = 'Every arrangement is tailored to your event. Start with the starter package, then add what your celebration needs.';
export const MENU_CAPACITY: Rich = ['For more children, add practitioners to suit. The crèche is registered for ', { pending: 'wedding_creche.creche_capacity' }, ' aged ', { pending: 'wedding_creche.creche_age_range' }, '.'];
export const MENU_CAPACITY_VERIFY = 'Please confirm how larger groups are staffed and priced.';
export const MENU_INCLUDED: Rich[] = [
  ['Every booking includes ', { pending: 'wedding_creche.consultation' }, '.'],
  ['It also includes ', { pending: 'wedding_creche.setup_included' }, '.'],
];
export const MENU_FOOT = 'Final quotes depend on the event: the children, the hours, the venue and the options you choose. Your plan sets out the price, with an invoice through Xero once it’s agreed. There’s no online payment.';

export const COSTS_INTRO = "It depends on four things. Prices aren’t published yet, so the plan sets out the cost for the day.";
export const COSTS_VERIFY = 'Please confirm whether prices should appear on the site.';
export const COSTS: Item[] = [
  { title: 'The number of children', text: ['Their ages set how many of our team you need.'] },
  { title: 'The hours', text: ["Which parts of the day you’d like covered."] },
  { title: 'The venue', text: ['Where it is and how far our team travels. ', { pending: 'wedding_creche.travel_costs' }, '.'] },
  { title: 'Any extras', text: ['Chosen from ', { link: '/our-childcare#little-guest-experience', text: 'the menu' }, ' and agreed in your plan.'] },
];

export const WHERE: { text: Rich; verify?: string }[] = [
  { text: ['Our service area is being confirmed: ', { fact: 'wedding_creche.service_area', placeholder: 'area to be supplied' }] },
  { text: ['Planning another kind of celebration? ', { link: '/enquire', text: 'Tell us about it' }, " and we’ll let you know if we can help."] },
  { text: ["Looking for childcare beyond a wedding? We’re part of the Grow family, alongside ", { family: 'grow' }, ' and ', { family: 'cass' }, ' (a proposed relationship, still to be confirmed).'], verify: 'Please confirm how Grow Childcare, Clarkston After School Service and Wedding Crèche Scotland are related.' },
];

export const TEAM: Rich[] = [
  ['Weddings are new to some children and busy for all of them. That’s why the little guests are looked after by people who work in childcare every day.'],
  // Privacy (2 Dec), the same single-team approach as CASS: no individual staff names, biographies or photographs.
  ["We introduce ourselves as one team, so we don’t publish our staff’s names, biographies or photographs."],
];
export const TRUST: { label: string; value: Rich }[] = [
  { label: 'Staff checks', value: [{ pending: 'wedding_creche.staff_credentials' }, '.'] },
  { label: 'At every event', value: [{ pending: 'wedding_creche.event_lead' }, '.'] },
  { label: 'Experience', value: [{ fact: 'wedding_creche.evidence_of_experience', placeholder: 'To be supplied' }] },
];

export const NEXT_STEPS: Item[] = [
  { title: "We’ll be in touch", text: ['By phone or email, whichever suits you.'] },
  { title: "We’ll talk it through", text: ['The celebration, the venue and the little guests.'] },
  { title: "We’ll check the arrangements", text: ["If you’re a guest, or asking for someone else, we’ll check with whoever is organising the day."], verify: "Please confirm how you’d like guests’ childcare enquiries handled." },
  { title: "You’ll get a plan", text: ['The moments, the team and the price, in writing.'], verify: 'Please confirm whether the personalised childcare plan is complimentary.' },
];

// The parts of the day, with the same keys as "Which parts of the day?" in the enquiry form (so ?moments= fills it in).
export const MOMENTS: { id: string; name: string; hint: string }[] = [
  { id: 'ceremony', name: 'The ceremony', hint: 'The vows, then confetti' },
  { id: 'reception', name: 'Drinks reception', hint: 'Photos and catching up' },
  { id: 'breakfast', name: 'Wedding breakfast', hint: 'Dinner is served' },
  { id: 'speeches', name: 'The speeches', hint: 'Stories and toasts' },
  { id: 'evening', name: 'The evening', hint: 'The first dance and the ceilidh' },
];

const reserve: Faq = { id: 'reserve', q: 'Does an enquiry reserve a date or a place?', a: ['No. An enquiry starts the conversation. ', { fact: 'wedding_creche.booking_terms' }] };
const numbers: Faq = { id: 'numbers', q: 'Do I need final numbers to get in touch?', a: ["No. Rough is fine. Tell us what you know and we’ll work out the rest together."] };
const guest: Faq = { id: 'guest', q: "I’m a guest. Can I ask about childcare for my own children?", a: ["Yes, please ask. Childcare at a wedding has to be agreed with whoever is organising it, or with the venue. We’ll check with them, and talk through how it would work, before anything is arranged. We can’t promise a place until it’s confirmed."], verify: "Please confirm how guests’ enquiries are handled, and whose agreement you need." };
const planners: Faq = { id: 'planners', q: "I’m a planner or a venue. Can we talk?", a: ["We’d be glad to hear from you. Tell us about the events you plan or host, and we’ll talk about how childcare could fit in."] };
const where: Faq = { id: 'where', q: 'Where do you work?', a: ['Our service area is being confirmed: ', { fact: 'wedding_creche.service_area', placeholder: 'area to be supplied' }] };

export const FAQ_HOME: Faq[] = [
  reserve, numbers, guest, planners,
  { id: 'cost', q: 'How much does wedding childcare cost?', a: ["It depends on how many children are coming, their ages, the hours and the venue. Prices aren’t published yet. ", { link: '/our-childcare#costs', text: "Here’s what changes the price" }, '.'] },
  where,
  { id: 'nanny', q: 'Is a wedding crèche the same as a wedding nanny?', a: ["Not quite. A nanny usually looks after one family’s children. A crèche is a team and a space at the venue for several families. Both can be excellent. ", { link: '/our-childcare#nanny-or-creche', text: "Here’s an honest comparison" }, '.'] },
];

export const FAQ_ALL: Faq[] = [
  reserve, numbers, guest, planners,
  { id: 'ages', q: 'What ages do you look after?', a: ['The crèche looks after children aged ', { pending: 'wedding_creche.creche_age_range' }, ', ', { pending: 'wedding_creche.creche_capacity' }, ' at a time. Tell us the ages coming and we’ll plan around them.'] },
  { id: 'staff', q: 'How many staff will there be?', a: ["It depends on the children’s ages and what each of them needs, so it’s worked out for each event and set out in your plan. ", { pending: 'wedding_creche.staffing_standards' }, '.'] },
  { id: 'registered', q: 'Is the crèche registered?', a: ["The crèche’s Care Inspectorate registration number is ", { pending: 'wedding_creche.care_inspectorate_number' }, ". We’ll verify it against the Care Inspectorate register before publishing. Babysitting is ", { pending: 'wedding_creche.babysitting_regulation' }, '.'], verify: "Please confirm this is right. We’ll check it against the Care Inspectorate register before publishing." },
  { id: 'food', q: 'What about food and allergies?', a: ['Allergies and dietary needs are discussed with each family directly, not through this website. How meals are arranged: ', { fact: 'wedding_creche.meals_and_dietary', placeholder: 'to be confirmed' }] },
  { id: 'parents', q: 'Can parents pop in during the day?', a: ["That’s being confirmed: ", { fact: 'wedding_creche.parent_visits', placeholder: 'to be supplied' }] },
  { id: 'ahead', q: 'How far ahead should I get in touch?', a: ["Whenever you know you’d like childcare. You don’t need a final date, venue or numbers to start the conversation."] },
  { id: 'nanny', q: 'Do you provide wedding nannies?', a: ["Yes, as a separate babysitting service: one of our team looking after one family’s children. It isn’t covered by the crèche’s registration. ", { link: '#nanny-or-creche', text: "Here’s how the two compare" }, '.'] },
  { id: 'pay', q: 'Can I pay online?', a: ["No. Once your plan is agreed, we’ll send you an invoice through Xero."], verify: 'Please confirm how and when you send invoices.' },
  // Waiting for Lesley (2 Dec): each answer is a marked placeholder in src/lib/pendingFacts.ts, never a guess.
  { id: 'prices', q: 'Are your prices on the website?', a: ['Not yet. How prices will be shown: ', { pending: 'wedding_creche.price_display' }, '.'] },
  { id: 'same-date', q: 'Can you look after the children at more than one wedding on the same date?', a: [{ pending: 'wedding_creche.weddings_per_date', placeholder: 'To be confirmed' }, '.'] },
  { id: 'evening', q: 'Is it different in the evening?', a: ['Additional practitioners have a day rate until 7pm and an evening rate from 7pm. How the evening rate works: ', { pending: 'wedding_creche.evening_rate' }, '.'] },
  { id: 'deposit', q: 'Is there a deposit, and what if we need to cancel?', a: ['Deposit: ', { pending: 'wedding_creche.deposit_terms' }, '. Cancelling: ', { pending: 'wedding_creche.cancellation_terms' }, '.'] },
];
