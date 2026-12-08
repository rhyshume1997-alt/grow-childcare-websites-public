// The vacancy layout, as pure functions so it can be tested without a browser and edited in one place.
// Only an approved vacancy with a named source is ever shown. Optional fields (salary, hours, closing date) show only if supplied.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const approvedVacancies = (list) => (list ?? []).filter((v) => v && v.approved === true && typeof v.source === 'string' && v.source.trim() && v.title);
export function vacancyHtml(v, { href = '/contact?topic=recruitment#enquire', services = {} } = {}) {
  const meta = [['Service', v.service ? (services[v.service] ?? v.service) : null], ['Where', v.location], ['Hours', v.hours], ['Pay', v.salary], ['Closing', v.closing]].filter(([, x]) => x);
  return `<li class="vacancy" data-vacancy="${esc(v.id ?? v.title)}"><h3>${esc(v.title)}</h3>${v.summary ? `<p>${esc(v.summary)}</p>` : ''}${meta.length ? `<dl class="vacancy-meta">${meta.map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` : ''}<a class="btn btn--ghost" href="${esc(href)}"><span>Ask about this role</span><svg class="arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h13M12 5.5l4.5 4.5-4.5 4.5"/></svg></a></li>`;
}
export const vacanciesHtml = (list, opts) => approvedVacancies(list).map((v) => vacancyHtml(v, opts)).join('');
