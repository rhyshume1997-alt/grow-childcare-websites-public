// Checks src/data/enquiry-routing.json when the site is built, so a mistake in it stops the build with a plain message.
// The routing stays simulated: nothing here can send an email.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// This site is for customers: general enquiries and each service. There is no recruitment or training route.
const REQUIRED = { 'cass-general': 'general enquiries' } as const;
const FORBIDDEN = ['recruitment', 'training'];

type Route = { label: string; inbox: string | null; status: string; source?: string; handledBy?: string; note?: string };
export interface EnquiryRoutingConfig {
  mode: string;
  routes: Record<string, Route>;
  delivery: { mode: string; provider: string; settings: Record<string, unknown>; credentials: string; switchOn: string[] };
}

export function checkEnquiryRouting(c: EnquiryRoutingConfig): string[] {
  const problems: string[] = [];
  if (c.mode !== 'simulated') problems.push(`mode is "${c.mode}". Only "simulated" is allowed until sending is approved.`);
  if (c.delivery?.mode !== 'simulated') problems.push(`delivery.mode is "${c.delivery?.mode}". Only "simulated" is allowed until sending is approved.`);
  for (const [key, what] of Object.entries(REQUIRED)) {
    const r = c.routes?.[key];
    if (!r) { problems.push(`route "${key}" (${what}) is missing.`); continue; }
    if (!r.inbox || !EMAIL.test(r.inbox)) problems.push(`route "${key}" (${what}) needs a valid email address.`);
    if (!r.label) problems.push(`route "${key}" needs a label.`);
    if (!['unverified', 'verified', 'proposed'].includes(r.status)) problems.push(`route "${key}" has an unknown status "${r.status}".`);
  }
  for (const k of FORBIDDEN) if (c.routes?.[k]) problems.push(`route "${k}" must not exist: this site has no recruitment or training content.`);
  for (const k of Object.keys(c.delivery?.settings ?? {})) {
    if (/pass|secret|token|key|user/i.test(k)) problems.push(`delivery.settings.${k} looks like a secret. Secrets are never written in this file.`);
  }
  return problems;
}

// Sending is ready to switch on when every setting has been supplied. It still stays simulated until the live handler is approved and built.
export function deliveryReady(c: EnquiryRoutingConfig): boolean {
  return Object.values(c.delivery.settings).every((v) => v !== null && v !== '');
}
