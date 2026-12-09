// Grow enquiry form. SIMULATED by default: nothing is sent, stored or followed up. When the site is built with GROW_ENQUIRY_LIVE=1 (a private
// build setting, see ENQUIRY-GOING-LIVE.md) the same form posts to the Resend handler in api/enquiry.mjs instead. The checking and the layout are the same.
// Routes that are links out to another business (Clarkston After School Service, Wedding Crèche Scotland) never post anywhere, live or simulated.
// Owned by the Grow builder (markup and styling). Routing and validation come from @grow/enquiry.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string }> };
type Nudge = { text: string; href: string | null; linkLabel: string };
type Props = { table: Table; routeOptions: [string, string][] | null; nudges?: Record<string, Nudge>; action?: string; variant?: 'general' | 'interest'; fixedRoute?: string; live?: boolean; ack?: boolean; liveRoutes?: string[]; linkOutRoutes?: string[]; turnstileKey?: string | null; showNotes?: boolean; showNotes?: boolean };
const LIVE_FAILED = 'Something went wrong, and your message was not sent. Please try again in a few minutes.';
const CHECK_NOT_SET = 'This form is not ready to take messages yet, and nothing was sent. Please try again later.';
const NOT_READY = 'That kind of message is not ready to take enquiries yet, and nothing was sent. Please choose another topic, or try again later.';
const CHECK_WAIT = 'Please complete the security check above, then send your message again. Nothing was sent.';
const CHECK_BLOCKED = 'The security check could not load, so nothing was sent. Please refresh the page and try again, or switch off anything that blocks it.';
const CHECK_FAILED = 'The security check did not pass, and your message was not sent. Please do the check again and send it again.';
type TS = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void };
const LIVE_THANKS = (label: string, acknowledged: boolean) => `Thank you. We have passed your message to ${label}.${acknowledged ? ' We have also sent you an email to say we have it.' : ''} Someone will be in touch.`;

export default function EnquiryForm({ table, routeOptions, nudges = {}, action = '/enquiry-simulated', variant = 'general', fixedRoute, live = false, ack = false, liveRoutes = [], linkOutRoutes = [], turnstileKey = null, showNotes = false }: Props) {
  const interest = variant === 'interest'; // the job or interest registration form: same checks, fixed to the recruitment route
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const tsBox = useRef<HTMLDivElement>(null);
  const tsId = useRef<string | undefined>(undefined);
  const tsToken = useRef('');
  const [tsBlocked, setTsBlocked] = useState(false);
  const ts = () => (window as unknown as { turnstile?: TS }).turnstile;
  // Tokens are single-use and expire after five minutes, so the widget is reset after every attempt.
  const tsReset = () => { tsToken.current = ''; try { ts()?.reset(tsId.current); } catch { /* the widget will offer a new check on its own */ } };
  const started = useRef(false);
  const [route, setRoute] = useState(fixedRoute ?? table.default);
  function onFirstInput() { if (!started.current) { started.current = true; track('enquiry_started', { site: table.site }); } }
  // Cloudflare Turnstile (Managed), only in a live build that has the public site key. Only Cloudflare's own script is loaded, with explicit render.
  useEffect(() => {
    if (!live || !turnstileKey) return;
    let gone = false;
    const mount = () => {
      if (gone || !tsBox.current || tsId.current !== undefined || !ts()) return;
      tsId.current = ts()!.render(tsBox.current, {
        sitekey: turnstileKey,
        callback: (t: string) => { tsToken.current = t; setTsBlocked(false); },
        'expired-callback': () => { tsToken.current = ''; },
        'error-callback': () => { tsToken.current = ''; setTsBlocked(true); },
      });
    };
    if (ts()) { mount(); return () => { gone = true; }; }
    let el = document.getElementById('cf-turnstile-script') as HTMLScriptElement | null;
    if (!el) { el = document.createElement('script'); el.id = 'cf-turnstile-script'; el.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; el.async = true; el.defer = true; document.head.appendChild(el); }
    const onError = () => setTsBlocked(true);
    el.addEventListener('load', mount); el.addEventListener('error', onError);
    return () => { gone = true; el?.removeEventListener('load', mount); el?.removeEventListener('error', onError); };
  }, []);
  useEffect(() => {
    // /contact?topic=wedding opens the form with that route chosen.
    const topic = new URLSearchParams(window.location.search).get('topic');
    if (!fixedRoute && topic && table.routes[topic]) setRoute(topic);
    formRef.current?.setAttribute('data-hydrated', 'true');
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setFailure(null);
    try {
      const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
      if (fixedRoute) data.route = fixedRoute;
      const res = simulateEnquiry(table, data);
      if (!res.ok) {
        setErrors(res.errors ?? {});
        setResult(null);
        track('enquiry_failed', { site: table.site });
        const first = Object.keys(res.errors ?? {})[0];
        if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
      setErrors({});
      // A customer route is a link out to that business's own website: nothing is posted from here, in either mode.
      if (res.routeKey && linkOutRoutes.includes(res.routeKey)) {
        setResult(`Nothing was sent from this form. ${table.routes[res.routeKey]?.label ?? 'That business'} takes its own enquiries: please use their website.`);
        return;
      }
      if (live) {
        // Live: a bot that fills the hidden field gets the same thanks and nothing is posted. Everything else goes to the handler, and the
        // success message and the event only happen once the handler says the team's email was sent.
        if (!res.routed) { setResult('Thank you. We have your message.'); return; }
        if (!res.routeKey || !liveRoutes.includes(res.routeKey)) { setResult(null); setFailure(NOT_READY); track('enquiry_failed', { site: table.site, reason: 'route_not_ready' }); return; } // a route with no mailbox set takes no messages
        if (turnstileKey && !tsToken.current) { setResult(null); setFailure(tsBlocked ? CHECK_BLOCKED : CHECK_WAIT); track('enquiry_failed', { site: table.site, reason: 'check_missing' }); return; }
        if (turnstileKey) data['cf-turnstile-response'] = tsToken.current;
        setSending(true);
        const reply = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then((r) => r.json().then((j) => ({ status: r.status, ...j }))).catch(() => null);
        setSending(false);
        if (turnstileKey) tsReset(); // always: a token works once
        if (reply?.ok) {
          setResult(LIVE_THANKS(res.routeKey ? (table.routes[res.routeKey]?.label ?? 'the team') : 'the team', Boolean(reply.acknowledged)));
          track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'false' });
          form.reset();
          return;
        }
        if (reply?.reason === 'invalid' && reply.errors) { setErrors(reply.errors); setResult(null); track('enquiry_failed', { site: table.site }); return; }
        setResult(null);
        setFailure(reply?.reason === 'captcha' ? CHECK_FAILED : reply?.reason === 'captcha_not_set' ? CHECK_NOT_SET : reply?.reason === 'route_not_set' ? NOT_READY : reply?.reason === 'slow_down' ? 'You have sent a few messages in a short time. Please wait a few minutes and try again.' : LIVE_FAILED);
        track('enquiry_failed', { site: table.site, reason: reply?.reason ? String(reply.reason).slice(0, 40) : 'error' });
        return;
      }
      setResult(res.routed ? res.acknowledgement : 'Simulation only. Nothing has been sent.');
      if (res.routed) track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true' }); // only after (simulated) success
    } catch (err) {
      // Anything unexpected: say so plainly, keep what the person typed, and never claim it was sent.
      setResult(null);
      setSending(false);
      if (live && turnstileKey) tsReset();
      setFailure(live ? LIVE_FAILED : 'Something went wrong and nothing has been sent. Please try again in a few minutes.');
      track('enquiry_error', { site: table.site });
    }
  }

  const err = (name: string) => (errors[name] ? <p className="field-error" id={`${id}-${name}-error`} data-error-for={name}>{errors[name]}</p> : null);
  const describedBy = (name: string, hint?: string) => [hint, errors[name] ? `${id}-${name}-error` : null].filter(Boolean).join(' ') || undefined;

  return (
    <form ref={formRef} className="enquiry" method="post" action={action} noValidate onSubmit={onSubmit} onInput={onFirstInput} data-simulated-enquiry={live ? undefined : ''} data-live-enquiry={live ? '' : undefined}>
      {live
        ? <p className="hint" id={`${id}-sim`}>We email your message to the right team{ack ? ' and send you one email to say we have it' : ''}. We do not store it on this website.</p>
        : showNotes ? <p className="hint" id={`${id}-sim`}>This form is a simulation. Nothing you type is sent or saved.</p> : null}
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
      {live && turnstileKey && <div ref={tsBox} className="turnstile" role="group" aria-label="Security check" data-turnstile="" />}
      <button type="submit" disabled={sending}>{live ? (sending ? 'Sending…' : (interest ? 'Register my interest' : 'Send enquiry')) : (interest ? 'Register my interest' : 'Send enquiry') + (showNotes ? ' (simulation)' : '')}</button>
      <div role="status" aria-live="polite" data-enquiry-result="">{result}</div>
      {failure && <div role="alert" className="field-error" data-enquiry-error="">{failure}</div>}
    </form>
  );
}
