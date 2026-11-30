// CASS enquiry form. SIMULATED routing only: nothing is sent, stored or followed up.
// Owned by the CASS builder (markup and styling). Routing and validation come from @grow/enquiry.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string; inbox?: string | null }> };
const SOMETHING_WRONG = 'Something went wrong, and nothing was sent. Please try again, or use the Famly enquiry form or email the team directly.';
const NOT_READY = 'That kind of enquiry is not ready to take messages yet, and nothing was sent. Please use the Famly enquiry form or email the team directly.';
type Props = { table: Table; routeOptions: [string, string][] | null };

export default function EnquiryForm({ table, routeOptions }: Props) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [route, setRoute] = useState(table.default);
  const started = useRef(false);
  function onFirstInput() { if (!started.current) { started.current = true; track('enquiry_started', { site: table.site }); } }

  useEffect(() => {
    // Links such as /contact-us?service=riverside#enquire preselect the service. Unknown values are ignored.
    const wanted = new URLSearchParams(location.search).get('service');
    if (wanted && routeOptions?.some(([value]) => value === wanted)) setRoute(wanted);
    formRef.current?.setAttribute('data-hydrated', 'true');
  }, []);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setFailure(null);
    try {
      const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
      const res = simulateEnquiry(table, data);
      if (!res.ok) {
        setErrors(res.errors ?? {});
        setResult(null);
        track('enquiry_failed', { site: table.site });
        const first = Object.keys(res.errors ?? {})[0];
        if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
      // A route with no mailbox cannot take a message, so say so plainly instead of showing a success.
      const routed = res.routeKey ? table.routes[res.routeKey] : undefined;
      if (res.routed && routed && !routed.inbox) {
        setErrors({});
        setResult(null);
        setFailure(NOT_READY);
        track('enquiry_failed', { site: table.site, reason: 'route_not_ready' });
        return;
      }
      setErrors({});
      setResult(res.routed ? (res.acknowledgement ?? null) : 'Simulation only. Nothing has been sent.');
      if (res.routed) track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true' }); // only after (simulated) success
    } catch {
      // Anything unexpected: say nothing was sent and point to the other routes. Nothing about the visitor is logged.
      setErrors({});
      setResult(null);
      setFailure(SOMETHING_WRONG);
      track('enquiry_failed', { site: table.site, reason: 'error' });
    }
  }

  const err = (name: string) => (errors[name] ? <p className="field-error" id={`${id}-${name}-error`} data-error-for={name}>{errors[name]}</p> : null);
  const describedBy = (name: string, hint?: string) => [hint, errors[name] ? `${id}-${name}-error` : null].filter(Boolean).join(' ') || undefined;

  return (
    <form ref={formRef} className="enquiry" method="post" action="/enquiry-simulated" noValidate onSubmit={onSubmit} onInput={onFirstInput} data-simulated-enquiry="">
      <p className="sim-note" id={`${id}-sim`}>This form is a simulation. Nothing you type is sent or saved.</p>
      <div className="field">
        <label htmlFor={`${id}-name`}>Your name</label>
        <input id={`${id}-name`} name="name" autoComplete="name" aria-invalid={errors.name ? true : undefined} aria-describedby={describedBy('name')} />
        {err('name')}
      </div>
      <div className="field">
        <label htmlFor={`${id}-email`}>Email address</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" aria-invalid={errors.email ? true : undefined} aria-describedby={describedBy('email')} />
        {err('email')}
      </div>
      {routeOptions && (
        <div className="field">
          <label htmlFor={`${id}-route`}>Which service is this about?</label>
          <select id={`${id}-route`} name="route" value={route} onChange={(e) => { setRoute(e.currentTarget.value); track('service_selected', { site: table.site, route: e.currentTarget.value }); }}>
            {routeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-message`}>Message (optional)</label>
        <textarea id={`${id}-message`} name="message" rows={4} aria-describedby={describedBy('message', `${id}-msg-hint`)} />
        <p className="hint" id={`${id}-msg-hint`}>Please don't include medical or support needs here. We'll talk about those with you directly.</p>
        {err('message')}
      </div>
      <div hidden>
        <label htmlFor={`${id}-hp`}>Leave this empty</label>
        <input id={`${id}-hp`} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn--primary">Send enquiry (simulation)</button>
      <div role="status" aria-live="polite" className="enquiry-result" data-enquiry-result="">{result}</div>
      {failure && <p role="alert" className="field-error" data-enquiry-error="">{failure}</p>}
    </form>
  );
}
