// SIMULATED enquiry routing. Pure functions: no network, no storage, no email, no follow-ups.
// Safe in the browser and on the server. The live handler is a separate, later, approved piece of work.

export const SENSITIVE_FIELDS = Object.freeze(['medical', 'medication', 'allergies', 'diagnosis', 'additional_support', 'asn', 'safeguarding', 'social_work', 'cv', 'attachment', 'file']);
export const HONEYPOT_FIELD = 'company_website';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEnquiry(input) {
  const errors = {};
  const name = String(input.name ?? '').trim();
  const email = String(input.email ?? '').trim();
  const message = String(input.message ?? '').trim();
  if (name.length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL.test(email)) errors.email = 'Please enter an email address we can reply to, like name@example.com.';
  if (message.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
  for (const key of Object.keys(input)) {
    if (SENSITIVE_FIELDS.includes(key.toLowerCase())) errors[key] = 'This form does not collect that information. We will talk about it with you directly.';
  }
  return errors;
}

export function simulateEnquiry(table, input) {
  if (!table || table.mode !== 'simulated') throw new Error('Refusing: routing table is not in simulated mode.');
  if (String(input[HONEYPOT_FIELD] ?? '').trim() !== '') {
    // Bots see the same success message; nothing would be routed.
    return { ok: true, simulated: true, sent: false, routed: false, reason: 'honeypot' };
  }
  const errors = validateEnquiry(input);
  if (Object.keys(errors).length) return { ok: false, simulated: true, sent: false, errors };
  const requested = String(input.route ?? '').trim();
  const key = requested && table.routes[requested] ? requested : table.default;
  const route = table.routes[key];
  return {
    ok: true,
    simulated: true,
    sent: false,
    routed: true,
    routeKey: key,
    fellBack: Boolean(requested) && key !== requested,
    label: route.label,
    inboxStatus: route.status,
    acknowledgement: acknowledgementText(route.label),
    followUps: [], // none in the initial prototype
  };
}

export function acknowledgementText(label) {
  return `Simulation only. Nothing has been sent. In the live site this enquiry would go to ${label}, and you would get one email saying we have it. That email is not a booking confirmation. A member of the team replies in person.`;
}
