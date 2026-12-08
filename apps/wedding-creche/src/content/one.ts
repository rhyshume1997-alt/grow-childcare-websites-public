// Copy for the one design (Rhys, 8 Dec 2026): his own words, with only spelling, capitals and punctuation fixed (the changes are
// listed in docs/HOME-COPY.md). Conversational on purpose, with fewer full stops: keep his voice when editing.
// The facts in his words (32 children, 3 months to 12 years, CS2026000473) are still unverified in the records, so a production build
// stays blocked by the facts they come from (see src/lib/pendingFacts.ts); here they're shown as he wrote them.

// B. The invitation card on the right of the home page's opening.
export const GLANCE_INVITE = {
  title: 'We invite you to look at what we do in a glance',
  top: 'We understand, every wedding is unique and so is every family! That’s why we plan and cater around you: your moments, your children and your venue of choice.',
  items: [
    { title: 'A registered crèche', text: 'We can provide care for up to 32 children from the ages of 3 months to 12 years old in a crèche setting at the designated venue. We are a professionally registered service and you can check us here at registration number CS2026000473.' },
    { title: 'Babysitting service', text: 'We do offer a babysitting service, where one of our team will spend it looking after one family’s children. Although babysitting is not a registered service, we provide it from registered professionals so the care is to the highest standard and you are in good hands.' },
  ],
};

// D. "On the day", now an order of service card. No times: this is our service, not a real schedule.
export const ORDER_OF_SERVICE = {
  title: 'Our order of service',
  kicker: 'Order of service',
  items: [
    { icon: 'room', title: 'A space of their own', text: 'Children get a space of their own. We set up a room at the venue where the crèche will be held, and it’s set up in good time before guests arrive.' },
    { icon: 'team', title: 'A team that understands and knows children', text: 'Our team work with children daily, they know how to make them feel welcome and comforted. Your children’s ages and needs will decide how many staff are needed too.' },
    { icon: 'plan', title: 'Plans that fit your timings', text: 'We work to your order of the day, not the other way around, so you know from the start of the day till the end your little ones are taken care of.' },
    { icon: 'cheers', title: 'Parents who can relax and enjoy themselves', text: 'The children are close by and available while being kept entertained, and parents know where to find them at any time.' },
  ],
};

// F. In place of "Whoever you are at the wedding" / "Who we help".
export const COUPLES = {
  heading: 'Couples aren’t the only ones who get in touch',
  intro: 'No matter who you are at the wedding, if there are children attending, we will have you covered on the day of celebrating and we would love to hear from you!',
  items: [
    { title: 'Getting married', text: 'Tell us more about the children attending and the day itself, we will work with you and plan the childcare around your needs.' },
    { title: 'Going as a guest', text: 'Bringing little ones to the wedding? Ask us! Childcare has to be agreed with the venue itself or those organising the wedding, so we will check with them before coming to any formal arrangements.' },
  ],
};

// I. "Let's have a chat about your plans" moved into the questions. The question is ours (Rhys's section had a heading, not a
// question); the answer is his words, unchanged, from src/copy/home.md.
export const CHAT_QUESTION = 'What’s included in the price, and are there any extra costs?';

// The crèche and babysitting descriptions on Our childcare use the same words (the copy is site-wide wherever the topic appears).
export const CRECHE_TEXT = GLANCE_INVITE.items[0].text;
export const BABYSITTING_TEXT = GLANCE_INVITE.items[1].text;
