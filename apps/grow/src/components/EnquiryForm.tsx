// Grow enquiry form. SIMULATED routing only: nothing is sent, stored or followed up.
// Owned by the Grow builder (markup and styling). Routing and validation come from @grow/enquiry.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string }> };
type Nudge = { text: string; href: string | null; linkLabel: string };
type Props = { table: Table; routeOptions: [string, string][] | null; nudges?: Record<string, Nudge>; action?: string; variant?: 'general' | 'interest'; fixedRoute?: string };

export default function EnquiryForm({ table, routeOptions, nudges = {}, action = '/enquiry-simulated', variant = 'general', fixedRoute }: Props) {
  const interest = variant === 'interest'; // the job or interest registration form: same checks, fixed to the recruitment route
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const started = useRef(false);
  const [route, setRoute] = useState(fixedRoute ?? table.default);
  function onFirstInput() { if (!started.current) { started.current = true; track('enquiry_started', { site: table.site }); } }
  useEffect(() => {
    // /contact?topic=wedding opens the form with that route chosen.
    const topic = new URLSearchParams(window.location.search).get('topic');
    if (!fixedRoute && topic && table.routes[topic]) setRoute(topic);
    formRef.current?.setAttribute('data-hydrated', 'true');
  }, []);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFailure(null);
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
      if (fixedRoute) data.route = fixedRoute;
      const res = simulateEnquiry(table, data);
      if (!res.ok) {
        setErrors(res.errors ?? {});
        setResult(null);
        track('enquiry_failed', { site: table.site });
        const first = Object.keys(res.errors ?? {})[0];
        if (first) (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
      setErrors({});
      setResult(res.routed ? res.acknowledgement : 'Simulation only. Nothing has been sent.');
      if (res.routed) track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true' }); // only after (simulated) success
    } catch (err) {
      // Anything unexpected: say so plainly, keep what the person typed, and never claim it was sent.
      setResult(null);
      setFailure('Something went wrong and nothing has been sent. Please try again, or email us instead.');
      track('enquiry_error', { site: table.site });
    }
  }

  const err = (name: string) => (errors[name] ? <p className="field-error" id={`${id}-${name}-error`} data-error-for={name}>{errors[name]}</p> : null);
  const describedBy = (name: string, hint?: string) => [hint, errors[name] ? `${id}-${name}-error` : null].filter(Boolean).join(' ') || undefined;

  return (
    <form ref={formRef} className="enquiry" method="post" action={action} noValidate onSubmit={onSubmit} onInput={onFirstInput} data-simulated-enquiry="">
      <p className="hint" id={`${id}-sim`}>This form is a simulation. Nothing you type is sent or saved.</p>
      {fixedRoute && <input type="hidden" name="route" value={fixedRoute} />}
      <div>
        <label htmlFor={`${id}-name`}>Your name</label>
        <input id={`${id}-name`} name="name" autoComplete="name" aria-invalid={errors.name ? true : undefined} aria-describedby={describedBy('name')} />
        {err('name')}
      </div>
      <div>
        <label htmlFor={`${id}-email`}>Email address</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" aria-invalid={errors.email ? true : undefined} aria-describedby={describedBy('email')} />
        {err('email')}
      </div>
      {routeOptions && !fixedRoute && (
        <div>
          <label htmlFor={`${id}-route`}>What is your enquiry about?</label>
          <select id={`${id}-route`} name="route" value={route} aria-describedby={nudges[route] ? `${id}-nudge` : undefined} onChange={(e) => { setRoute(e.currentTarget.value); track('service_selected', { site: table.site, route: e.currentTarget.value }); }}>
            {routeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {nudges[route] && (
            <p className="nudge" id={`${id}-nudge`} data-route-nudge={route}>
              {nudges[route].text}{' '}
              {nudges[route].href && <a href={nudges[route].href!} onClick={() => track('sister_link_clicked', { to: route })}>{nudges[route].linkLabel}</a>}
            </p>
          )}
        </div>
      )}
      <div>
        <label htmlFor={`${id}-message`}>{interest ? 'What are you interested in? (optional)' : 'Message (optional)'}</label>
        <textarea id={`${id}-message`} name="message" rows={4} aria-describedby={describedBy('message', `${id}-msg-hint`)} />
        <p className="hint" id={`${id}-msg-hint`}>{interest ? "Tell us a little about yourself and the kind of work you are looking for. Please don't attach or paste a CV, and don't include medical or personal details; we'll talk about those with you directly." : "Please don't include medical or support needs here. We'll talk about those with you directly."}</p>
        {err('message')}
      </div>
      <div hidden>
        <label htmlFor={`${id}-hp`}>Leave this empty</label>
        <input id={`${id}-hp`} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit">{interest ? 'Register my interest (simulation)' : 'Send enquiry (simulation)'}</button>
      <div role="status" aria-live="polite" data-enquiry-result="">{result}</div>
      {failure && <div role="alert" className="field-error" data-enquiry-error="">{failure}</div>}
    </form>
  );
}
