// Enquiry delivery, READY BUT SWITCHED OFF. The site simulates every enquiry. This file is the routing and message code that
// would send one, so that going live is a configuration change once SMTP details exist (see ENQUIRY-GOING-LIVE.md).
//
//   - Default: mode "simulated". deliver() sends nothing and says so.
//   - "live" needs ENQUIRY_MODE=live AND every SMTP setting below, supplied by the deployment (never committed to the repo):
//       SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
//     and a transport object ({ send(message) }) built by the server code that holds the SMTP credentials. No mail library is
//     installed here and nothing in the browser can reach this code.
//   - Recipients come from src/data/enquiry.mjs: recruitment and training to HR, general (and, proposed, professional) to office administration.
import { ENQUIRY_ROUTES, RECIPIENTS } from '../src/data/enquiry.mjs';

export const REQUIRED_SETTINGS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'];

export function deliveryConfig(env = {}) {
  const mode = env.ENQUIRY_MODE === 'live' ? 'live' : 'simulated';
  const missing = mode === 'live' ? REQUIRED_SETTINGS.filter((k) => !String(env[k] ?? '').trim()) : [];
  return { mode, missing, ready: mode === 'live' && missing.length === 0 };
}

export function recipientFor(routeKey) {
  const route = ENQUIRY_ROUTES.find((r) => r.key === routeKey);
  if (!route) return null; // the two customer routes (cass, wedding) go to those businesses' own websites, never to Grow's inboxes
  return { routeKey, label: route.label, team: RECIPIENTS[route.recipient].label, inbox: RECIPIENTS[route.recipient].inbox, proposed: Boolean(route.proposed) };
}

// One line only, so a name or address can never add a header (no line breaks, a sensible length).
const oneLine = (v, n = 200) => String(v ?? '').replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export function buildMessage(routeKey, form, env = {}) {
  const r = recipientFor(routeKey); if (!r || !r.inbox) throw new Error(`No inbox for route "${routeKey}"`);
  const name = oneLine(form.name), email = oneLine(form.email), message = String(form.message ?? '').replace(/\r\n/g, '\n').slice(0, 2000);
  return {
    to: r.inbox,
    from: env.MAIL_FROM ?? null,
    replyTo: email,
    subject: oneLine(`Website enquiry: ${r.label}`),
    text: [`Enquiry from the Grow Childcare website (${r.label}).`, `Name: ${name}`, `Email: ${email}`, '', message || '(no message)', '', 'Sent from the website enquiry form. Reply to this email to answer the sender.'].join('\n'),
  };
}

// Sends nothing unless live mode is fully configured AND a transport is supplied. Never throws a secret into its result.
export async function deliver(routeKey, form, { env = {}, transport = null } = {}) {
  const cfg = deliveryConfig(env);
  if (!cfg.ready) return { sent: false, simulated: true, reason: cfg.mode === 'live' ? `live mode is missing: ${cfg.missing.join(', ')}` : 'simulated mode' };
  if (!transport || typeof transport.send !== 'function') return { sent: false, simulated: true, reason: 'no transport supplied' };
  const message = buildMessage(routeKey, form, env);
  await transport.send(message);
  return { sent: true, simulated: false, to: message.to };
}
