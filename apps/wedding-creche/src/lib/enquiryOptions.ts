// The answers the enquiry form offers. Kept here so the live handler (api/enquiry.mjs, which must stay self-contained) can be
// checked against them: a test fails if the two lists drift apart. Plain data only, safe in the browser.
export type Who = '' | 'couple' | 'guest' | 'family' | 'planner' | 'venue' | 'other';
export const WHO: [Exclude<Who, ''>, string][] = [
  ['couple', "We’re getting married"],
  ['guest', "I’m attending as a guest"],
  ['family', "I’m a parent or relative helping organise the wedding"],
  ['planner', "I’m a wedding planner or event organiser"],
  ['venue', "I’m enquiring on behalf of a venue"],
  ['other', 'Other'],
];
export const MOMENTS: [string, string][] = [['ceremony', 'Ceremony'], ['reception', 'Drinks reception'], ['breakfast', 'Wedding breakfast'], ['speeches', 'Speeches'], ['evening', 'Evening'], ['unsure', 'Not sure yet']];
export const AGE_BANDS: [string, string][] = [['under-1', 'Under 1'], ['1-2', '1 to 2'], ['3-5', '3 to 5'], ['6-8', '6 to 8'], ['9-12', '9 to 12'], ['unsure', 'Not sure yet']];
// Rough numbers only. A guest is asking about their own children, so their choices are smaller.
export const GUEST_COUNTS: [string, string][] = [['', 'Choose a number'], ['1', '1'], ['2', '2'], ['3', '3'], ['4+', '4 or more'], ['unsure', 'Not sure yet']];
export const COUNTS: [string, string][] = [
  ['', 'Choose a rough number'], ['1-5', '1 to 5'], ['6-10', '6 to 10'],
  ['11-20', '11 to 20'], ['21-30', '21 to 30'], ['30+', 'More than 30'], ['unsure', 'Not sure yet'],
];
// Answers that can be ticked more than once: sent as lists, so none is lost.
export const MULTI_FIELDS = ['bands', 'moments', 'services'];
