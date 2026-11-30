// Enquiry delivery: READY TO SWITCH ON, NOT SWITCHED ON. Nothing in this file sends anything.
// The site is static, and every form is simulated (@grow/enquiry). Live email needs a small server function, the
// credentials below in the hosting settings (never in this public repository), and the owner's approval. That
// function would call deliveryStatus() and composeEnquiryEmail() from here, so routing and wording are decided once.
// See docs/ENQUIRY-DELIVERY.md for the switch-on steps.
import { DIRECTOR_ROUTE, OFFICE_ROUTE, ROUTE_LABELS } from '../data/recipients';

type Env = Record<string, string | undefined>;
export type DeliveryMode = 'simulated' | 'smtp' | 'microsoft-graph';
export const DELIVERY_MODES: DeliveryMode[] = ['simulated', 'smtp', 'microsoft-graph'];

// Where each route's email goes. A default is only given for an address that's already public on the site.
export const RECIPIENTS: Record<string, { label: string; inboxEnv: string; defaultInbox: string | null }> = {
  [DIRECTOR_ROUTE]: { label: ROUTE_LABELS[DIRECTOR_ROUTE], inboxEnv: 'WCS_BOOKINGS_INBOX', defaultInbox: null },
  [OFFICE_ROUTE]: { label: ROUTE_LABELS[OFFICE_ROUTE], inboxEnv: 'WCS_GENERAL_INBOX', defaultInbox: 'hello@growchildcare.co.uk' },
};

// The settings each way of sending needs. Names only: the values live in the hosting settings.
export const REQUIRED: Record<Exclude<DeliveryMode, 'simulated'>, string[]> = {
  smtp: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'WCS_FROM_ADDRESS'],
  'microsoft-graph': ['MS_TENANT_ID', 'MS_CLIENT_ID', 'MS_CLIENT_SECRET', 'MS_SENDER_MAILBOX'],
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function inboxFor(route: string, env: Env = process.env): string | null {
  const r = RECIPIENTS[route] ?? RECIPIENTS[OFFICE_ROUTE];
  const v = (env[r.inboxEnv] ?? r.defaultInbox ?? '').trim();
  return EMAIL.test(v) ? v : null;
}

/** Whether live delivery could run. It's "live" only with a mode, every setting, every inbox and WCS_ENQUIRY_LIVE=yes. */
export function deliveryStatus(env: Env = process.env) {
  const asked = (env.WCS_ENQUIRY_DELIVERY ?? 'simulated') as DeliveryMode;
  const mode: DeliveryMode = DELIVERY_MODES.includes(asked) ? asked : 'simulated';
  if (mode === 'simulated') return { mode, live: false, missing: [] as string[], reason: 'Simulated: nothing is sent.' };
  const missing = REQUIRED[mode].filter((k) => !(env[k] ?? '').trim());
  for (const [route, r] of Object.entries(RECIPIENTS)) if (!inboxFor(route, env)) missing.push(r.inboxEnv);
  const switchedOn = env.WCS_ENQUIRY_LIVE === 'yes';
  if (!switchedOn) missing.push('WCS_ENQUIRY_LIVE=yes');
  return { mode, live: missing.length === 0, missing, reason: missing.length ? `Not live: missing ${missing.join(', ')}.` : `Live by ${mode}.` };
}

// Only these answers go into the email. Anything else (the hidden anti-spam field, unexpected keys) is dropped.
const FIELDS: [string, string][] = [
  ['enquirer', 'Who is enquiring'], ['date', 'Date'], ['date_unknown', 'Date not fixed yet'], ['date_rough', 'Roughly when'],
  ['venue', 'Venue'], ['venue_unknown', 'Venue not chosen yet'], ['guest_count', 'Roughly how many children'], ['bands', 'Rough ages'],
  ['moments', 'Parts of the day'], ['message', 'Message'], ['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['organisation', 'Organisation'],
];

/** The email an enquiry would become. Pure: it builds the message and sends nothing. */
export function composeEnquiryEmail(route: string, input: Record<string, string | string[] | undefined>, env: Env = process.env) {
  const key = RECIPIENTS[route] ? route : OFFICE_ROUTE;
  const line = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(', ') : String(v ?? '')).trim();
  const body = FIELDS.map(([k, label]) => [label, line(input[k])] as const).filter(([, v]) => v).map(([label, v]) => `${label}: ${v}`);
  const booking = key === DIRECTOR_ROUTE;
  return {
    to: inboxFor(key, env),
    replyTo: EMAIL.test(line(input.email)) ? line(input.email) : null,
    subject: `${booking ? 'Wedding childcare enquiry' : 'General enquiry'}${line(input.date) ? ` for ${line(input.date)}` : ''} (website)`,
    text: [...body, '', 'Sent from the Wedding Crèche Scotland website. This is an enquiry, not a booking.'].join('\n'),
  };
}
