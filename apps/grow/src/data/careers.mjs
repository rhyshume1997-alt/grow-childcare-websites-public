// Careers content. EDIT THIS FILE to change what the careers page says.
// NEVER invent a vacancy, salary, qualification or benefit. Nothing below states one.
//
// VACANCIES: add a vacancy only when the client has approved it. An entry shows on the page only if `approved` is true AND
// `source` says who approved it and when; anything else is ignored (see lib/vacancies.mjs). With no approved vacancy the page
// offers a general expression of interest instead.
//   { id: 'after-school-practitioner', title: 'After school practitioner', service: 'cass', location: 'Clarkston',
//     hours: 'Term time, afternoons', summary: 'One or two plain sentences.', salary: 'Only if approved to publish',
//     closing: '2027-01-31', approved: true, source: 'Approved by Lesley, email 2027-01-05' }
export const VACANCIES = [];

// The four things the page explains. `text` is DRAFT wording for the client to approve.
export const CAREER_AREAS = [
  { key: 'working', title: 'Working within childcare', text: 'Childcare is about people: the children, their families and the colleagues you work alongside. We would rather you heard about the work from us directly, so ask us what a day looks like in each of our services.' },
  { key: 'development', holding: true, /* holding text, not shown until the team has agreed the wording */ title: 'Career development', text: 'We want people to be able to grow in their work. How that works in practice, such as who supports you and what the next step could be, is something we will set out here once the team has agreed the wording. Until then, ask HR.' },
  { key: 'environment', title: 'The working environment', text: 'Grow Childcare runs more than one service, from after school care in Clarkston to childcare at weddings and events, so the places and the pace of the work differ. Tell us what you are looking for and we will tell you where it might fit.' },
  { key: 'training', title: 'Staff training', text: 'Looking after children well means people keep learning. Our approach to staff training has its own page.', href: '/training', linkLabel: 'Training and development' },
];
