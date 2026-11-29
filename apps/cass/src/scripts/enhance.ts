// Progressive enhancement for the CASS prototype. Everything here is optional: with scripting off the pages still show
// every service detail and the school list, and the contact routes still work.
import { track } from '@grow/analytics';

// 1. Deep links. /our-services#riverside opens that service, scrolls its row into view and focuses its summary.
function openFromHash(initial: boolean) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  const details = target?.closest('details');
  if (!details) return;
  details.open = true;
  const summary = details.querySelector('summary');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Wait one frame so the opened panel has its size before we scroll.
  requestAnimationFrame(() => {
    details.scrollIntoView({ block: 'start', behavior: initial || reduce ? 'auto' : 'smooth' });
    (summary as HTMLElement | null)?.focus({ preventScroll: true });
  });
}
openFromHash(true);
addEventListener('hashchange', () => openFromHash(false));

// 2. School finder. Filters the list of schools as you type. The full list stays in the HTML.
document.querySelectorAll<HTMLElement>('[data-finder]').forEach((finder) => {
  const input = finder.querySelector<HTMLInputElement>('input[type="search"]');
  const items = [...finder.querySelectorAll<HTMLElement>('[data-school]')];
  const count = finder.querySelector<HTMLElement>('[data-finder-count]');
  const empty = finder.querySelector<HTMLElement>('[data-finder-empty]');
  if (!input) return;
  // The search box only makes sense with scripting on, so it ships hidden.
  const box = finder.querySelector<HTMLElement>('[data-finder-search]');
  if (box) box.hidden = false;
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const li of items) {
      const hit = !q || (li.dataset.school ?? '').includes(q);
      li.hidden = !hit;
      if (hit) shown += 1;
    }
    if (empty) empty.hidden = shown !== 0;
    if (count) count.textContent = q ? `${shown} of ${items.length} schools shown` : '';
  });
});

// 3. Analytics events (no provider loads, nothing leaves the browser). Props are short strings, never personal details.
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest('a');
  if (!a) return;
  const route = a.getAttribute('data-route') ?? '';
  if (a.hasAttribute('data-service-link')) track('service_selected', { route });
  else if (a.getAttribute('data-contact') === 'phone') track('phone_clicked', { route });
  else if (a.getAttribute('data-contact') === 'email') track('email_clicked', { route });
  else if (a.hasAttribute('data-famly')) track('famly_link_clicked', { route: 'enquiry-form' });
});
// toggle does not bubble, so listen in the capture phase.
document.addEventListener('toggle', (e) => {
  const d = e.target as HTMLDetailsElement;
  if (d instanceof HTMLDetailsElement && d.open && d.dataset.service) track('disclosure_opened', { route: d.dataset.service });
}, { capture: true });
document.querySelectorAll('a[data-cross-site]').forEach((a) => a.addEventListener('click', () => track('sister_link_clicked', { to: a.getAttribute('data-cross-site') ?? '' })));
