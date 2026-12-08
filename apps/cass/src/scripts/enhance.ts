// Progressive enhancement for the CASS prototype. Everything here is optional: with scripting off the pages still show
// every service in full, and the contact routes still work.
import { track } from '@grow/analytics';

// 0. A link to a service (#riverside, or the Go to your service row) opens that service, scrolls to it and puts focus on its name. Native details already
// reveals a closed panel when the address points inside it; this makes sure it also scrolls and focuses on every browser.
function openFromHash(initial: boolean) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const details = document.getElementById(id)?.closest('details');
  if (!details) return;
  details.open = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => {
    details.scrollIntoView({ block: 'start', behavior: initial || reduce ? 'auto' : 'smooth' });
    details.querySelector('summary')?.focus({ preventScroll: true });
  });
}
openFromHash(true);
addEventListener('hashchange', () => openFromHash(false));

// 1. Analytics events (no provider loads, nothing leaves the browser). Props are short strings, never personal details.
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest('a');
  if (!a) return;
  const route = a.getAttribute('data-route') ?? '';
  if (a.hasAttribute('data-service-link')) track('service_selected', { route });
  else if (a.getAttribute('data-contact') === 'phone') track('phone_clicked', { route });
  else if (a.getAttribute('data-contact') === 'email') track('email_clicked', { route });
});
// toggle does not bubble, so listen in the capture phase.
document.addEventListener('toggle', (ev) => {
  const d = ev.target as HTMLDetailsElement;
  if (d instanceof HTMLDetailsElement && d.open && d.dataset.service) track('disclosure_opened', { route: d.dataset.service });
}, { capture: true });
document.querySelectorAll('a[data-cross-site]').forEach((a) => a.addEventListener('click', () => track('sister_link_clicked', { to: a.getAttribute('data-cross-site') ?? '' })));

// 3. Markers view (preview only): Annotated shows the pills, Clean hides every marker, Notes adds why. Remembered between pages.
const MARKERS = ['annotated', 'clean', 'notes'];
function setMarkers(mode: string, remember: boolean) {
  if (!MARKERS.includes(mode)) mode = 'annotated';
  document.documentElement.setAttribute('data-markers', mode);
  document.querySelectorAll<HTMLButtonElement>('[data-markers-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.markersSet === mode)));
  if (remember) { try { localStorage.setItem('cass-markers', mode); } catch { /* storage is off: the view still changes for this page */ } }
}
let savedMode = 'annotated';
try { savedMode = localStorage.getItem('cass-markers') ?? 'annotated'; } catch { /* storage is off */ }
document.querySelectorAll<HTMLElement>('[data-markers]').forEach((g) => { g.setAttribute('data-ready', ''); }); // the switch needs scripting: its space is reserved, and it shows once the script runs
// With no switch in the page (the default build) the page keeps the clean view it was built with, whatever an earlier visit saved.
if (document.querySelector('[data-markers-set]')) setMarkers(savedMode, false);
document.addEventListener('click', (e) => {
  const b = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-markers-set]');
  if (b) setMarkers(b.dataset.markersSet ?? 'annotated', true);
});

// 4. Press feedback. The look is one CSS rule (styles/system.css). Two small things belong here: the short vibration where the device has one,
// and a no-op touch listener, which iPhone Safari needs before it shows :active at all. The vibration is feature-detected (iPhone Safari has none,
// so the visual press carries it there), is skipped for disabled controls and when the visitor prefers reduced motion, and makes no sound.
document.addEventListener('touchstart', () => {}, { passive: true });
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const PRESSABLE = '.btn, summary, .vbar a, .vbar button';
document.addEventListener('pointerdown', (e) => {
  if (!canVibrate || reducedMotion.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const el = (e.target as Element | null)?.closest(PRESSABLE);
  if (!el || (el.tagName === 'SUMMARY' && !el.querySelector('.s-toggle'))) return; // only the Show details and Hide details rows are buttons
  if (el.matches(':disabled, [disabled], [aria-disabled="true"]') || el.closest('fieldset:disabled')) return;
  try { navigator.vibrate(10); } catch { /* some browsers refuse without a recent tap: nothing to do */ }
}, { passive: true });

// 5. Public service emails, put together here so no address or mailto: link is in the page source (src/components/EmailLink.astro). Without scripting
// the visitor keeps the link to the enquiry form.
document.querySelectorAll<HTMLElement>('[data-email-slot]').forEach((slot) => {
  try {
    const unpack = (s: string) => atob(s.split('').reverse().join(''));
    const address = `${unpack(slot.dataset.eu ?? '')}@${unpack(slot.dataset.ed ?? '')}`;
    const a = document.createElement('a');
    a.href = `mailto:${address}`;
    a.textContent = address;
    a.setAttribute('data-contact', 'email');
    a.setAttribute('data-route', slot.dataset.route ?? '');
    slot.replaceChildren(a);
  } catch { /* leave the link to the enquiry form in place */ }
});
