// CASS enquiry form. SIMULATED by default: nothing is sent, stored or followed up. When the site is built with CASS_ENQUIRY_LIVE=1 (a private build
// setting, see CONTENT-GUIDE.md) the same form posts to the Resend handler in api/enquiry.mjs instead. The checking and the layout are the same.
// Owned by the CASS builder (markup and styling). Routing and validation come from @grow/enquiry.
import { useEffect, useId, useRef, useState } from 'react';
import { simulateEnquiry, HONEYPOT_FIELD } from '@grow/enquiry';
import { track } from '@grow/analytics';

type Table = { mode: string; site: string; default: string; routes: Record<string, { label: string; status: string; inbox?: string | null }> };
const SOMETHING_WRONG = 'Something went wrong, and nothing was sent. Please try again, or call your service directly.';
const NOT_READY = 'That kind of enquiry is not ready to take messages yet, and nothing was sent. Please call your service directly.';
type Props = { table: Table; routeOptions: [string, string][] | null; live?: boolean; ack?: boolean; turnstileSiteKey?: string | null };
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const CHECK_MISSING = 'Please complete the security check before you send your enquiry.';
const CHECK_BLOCKED = 'The security check could not load, so your enquiry cannot be sent from this page. Please try again, or call your service directly.';
type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void };
const NOT_CONFIGURED = 'This form is switched on but its security check is not set up yet, so your enquiry was not sent. Please call your service directly.';
const LIVE_FAILED = 'Something went wrong, and your enquiry was not sent. Please try again, or call your service directly.';
const LIVE_THANKS = (label: string, acknowledged: boolean) => `Thank you. We have passed your enquiry to ${label}.${acknowledged ? ' We have also sent you an email to say we have it. That email is not a booking confirmation.' : ''} A member of the team will be in touch.`;

export default function EnquiryForm({ table, routeOptions, live = false, ack = false, turnstileSiteKey = null }: Props) {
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

  const [sending, setSending] = useState(false);

  // Cloudflare Turnstile (Managed), only in a live build that has the public site key. Cloudflare's own script is loaded here, once, with explicit render.
  const check = !!(live && turnstileSiteKey);
  const widgetEl = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const [checkState, setCheckState] = useState<'loading' | 'ready' | 'blocked'>('loading');
  useEffect(() => {
    if (!check) return;
    let cancelled = false;
    const mount = () => {
      const t = (window as unknown as { turnstile?: Turnstile }).turnstile;
      if (cancelled || !t || !widgetEl.current || widgetId.current) return;
      widgetId.current = t.render(widgetEl.current, {
        sitekey: turnstileSiteKey,
        callback: (v: string) => { token.current = v; setFailure(null); },
        'expired-callback': () => { token.current = null; },
        'error-callback': () => { token.current = null; setCheckState('blocked'); },
      });
      setCheckState('ready');
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (existing) { if ((window as unknown as { turnstile?: Turnstile }).turnstile) mount(); else existing.addEventListener('load', mount); }
    else {
      const sc = document.createElement('script');
      sc.src = TURNSTILE_SRC; sc.async = true; sc.defer = true; sc.setAttribute('data-turnstile', '');
      sc.onload = mount; sc.onerror = () => { if (!cancelled) setCheckState('blocked'); };
      document.head.appendChild(sc);
    }
    return () => { cancelled = true; };
  }, [check, turnstileSiteKey]);
  function resetCheck() {
    token.current = null;
    const t = (window as unknown as { turnstile?: Turnstile }).turnstile;
    if (t && widgetId.current) { try { t.reset(widgetId.current); } catch { /* the widget is gone: nothing to reset */ } }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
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
      if (live) {
        // Live: a bot that fills the hidden field gets the same thanks and nothing is posted. Everything else goes to the handler,
        // and the success message and the event only happen once the handler says the team's email was sent.
        if (!res.routed) { setResult('Thank you. We have your enquiry.'); return; }
        if (check && checkState === 'blocked') { setResult(null); setFailure(CHECK_BLOCKED); track('enquiry_failed', { site: table.site, reason: 'check_blocked' }); return; }
        if (check && !token.current) { setResult(null); setFailure(CHECK_MISSING); track('enquiry_failed', { site: table.site, reason: 'check_missing' }); return; }
        setSending(true);
        const body = check ? { ...data, 'cf-turnstile-response': token.current } : data;
        const reply = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json().then((j) => ({ status: r.status, ...j }))).catch(() => null);
        setSending(false);
        if (check) resetCheck(); // a token works once, and expires after five minutes
        if (reply?.ok) {
          setResult(LIVE_THANKS(routed?.label ?? 'the team', Boolean(reply.acknowledged)));
          track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'false' });
          form.reset();
          return;
        }
        if (reply?.reason === 'invalid' && reply.errors) { setErrors(reply.errors); setResult(null); track('enquiry_failed', { site: table.site }); return; }
        setResult(null);
        setFailure(reply?.reason === 'turnstile_not_configured' ? NOT_CONFIGURED : reply?.reason === 'verify' ? 'The security check did not pass. Please try again, or call your service directly.' : reply?.reason === 'slow_down' ? 'You have sent a few enquiries in a short time. Please wait a few minutes, or call your service directly.' : LIVE_FAILED);
        track('enquiry_failed', { site: table.site, reason: reply?.reason ? String(reply.reason).slice(0, 40) : 'error' });
        return;
      }
      setResult(res.routed ? (res.acknowledgement ?? null) : 'Simulation only. Nothing has been sent.');
      if (res.routed) track('enquiry_submitted', { site: table.site, route: res.routeKey ?? 'none', simulated: 'true' }); // only after (simulated) success
    } catch {
      // Anything unexpected: say nothing was sent and point to the other routes. Nothing about the visitor is logged.
      setErrors({});
      setResult(null);
      setSending(false);
      setFailure(live ? LIVE_FAILED : SOMETHING_WRONG);
      track('enquiry_failed', { site: table.site, reason: 'error' });
    }
  }

  const err = (name: string) => (errors[name] ? <p className="field-error" id={`${id}-${name}-error`} data-error-for={name}>{errors[name]}</p> : null);
  const describedBy = (name: string, hint?: string) => [hint, errors[name] ? `${id}-${name}-error` : null].filter(Boolean).join(' ') || undefined;

  return (
    <form ref={formRef} className="enquiry" method="post" action="/enquiry-simulated" noValidate onSubmit={onSubmit} onInput={onFirstInput} data-simulated-enquiry={live ? undefined : ''} data-live-enquiry={live ? '' : undefined}>
      {live
        ? <p className="sim-note" id={`${id}-sim`}>Draft wording for your approval. We email your message to the service team{ack ? ' and send you one email to say we have it' : ''}. We do not store it on this website.</p>
        : <p className="sim-note" id={`${id}-sim`}>This form is a simulation. Nothing you type is sent or saved.</p>}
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
      {check && (
        <div className="field" data-turnstile-field="">
          <div ref={widgetEl} data-turnstile-widget="" />
          {checkState === 'blocked' && <p className="field-error" role="alert" data-turnstile-blocked="">{CHECK_BLOCKED}</p>}
        </div>
      )}
      <div hidden>
        <label htmlFor={`${id}-hp`}>Leave this empty</label>
        <input id={`${id}-hp`} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn--primary" disabled={sending}>{live ? (sending ? 'Sending…' : 'Send enquiry') : 'Send enquiry (simulation)'}</button>
      <div role="status" aria-live="polite" className="enquiry-result" data-enquiry-result="">{result}</div>
      {failure && <p role="alert" className="field-error" data-enquiry-error="">{failure}</p>}
    </form>
  );
}
