// One event API for all three sites. PROTOTYPE: no provider is loaded and nothing leaves the browser.
// Events are dispatched as a DOM CustomEvent ("grow:analytics") so tests can observe them.
// Events agreed in the source pack (START HERE, Rev 1): service selection, sister links, enquiry start and
// successful submit. enquiry_submitted fires only after an actual success. In the prototype that success is
// simulated, so it always carries simulated: 'true'. No personal details in any event.
export const EVENTS = Object.freeze(['service_selected', 'sister_link_clicked', 'enquiry_started', 'enquiry_submitted', 'enquiry_failed', 'phone_clicked', 'email_clicked', 'disclosure_opened', 'famly_link_clicked']);
const BLOCKED_KEYS = /name|email|phone|message|address|child|age|dob|postcode/i;

export function buildEvent(event, props = {}) {
  if (!EVENTS.includes(event)) throw new Error(`Unknown analytics event "${event}"`);
  for (const k of Object.keys(props)) if (BLOCKED_KEYS.test(k)) throw new Error(`Analytics property "${k}" could carry personal data`);
  for (const v of Object.values(props)) if (typeof v !== 'string' || v.length > 80) throw new Error('Analytics properties must be short strings');
  return { event, props, ts: Date.now() };
}

export function track(event, props) {
  const payload = buildEvent(event, props);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('grow:analytics', { detail: payload }));
  return payload;
}
