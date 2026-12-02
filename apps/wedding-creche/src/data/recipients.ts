// Who an enquiry goes to. Owned by the Wedding Crèche builder. Simulated unless the site is built with WEDDING_ENQUIRY_LIVE=1.
// Lesley, 30 Nov 2026: wedding and event booking enquiries go straight to Lesley; general enquiries go to the Grow
// Childcare office at hello@growchildcare.co.uk (already published on the site). Lesley's own address is never
// written here, because this repository is public: it's supplied privately when delivery is switched on (see
// api/enquiry.mjs and docs/ENQUIRY-DELIVERY.md). The shared table (facts/routing.yaml, lead owned) gets the same
// routes when the lead updates it; until then withWeddingRoutes() applies them, with no inboxes in the page.

export const DIRECTOR_ROUTE = 'wedding-director';
export const OFFICE_ROUTE = 'wedding-general';

// The words the visitor sees after a (simulated) send: "this enquiry would go to …".
export const ROUTE_LABELS: Record<string, string> = {
  [DIRECTOR_ROUTE]: 'Lesley (wedding and event bookings)',
  [OFFICE_ROUTE]: 'the Grow Childcare office (general enquiries)',
};

type Route = { label: string; inbox?: string | null; status: string; note?: string };
type Table = { mode: string; site: string; default: string; routes: Record<string, Route> };

export function withWeddingRoutes<T extends Table>(table: T): T {
  const routes: Record<string, Route> = { ...table.routes };
  for (const [key, label] of Object.entries(ROUTE_LABELS)) {
    // Labels only. Inboxes stay out of the page: the browser never needs them.
    routes[key] = { label, inbox: null, status: routes[key]?.status ?? 'missing' };
  }
  return { ...table, routes };
}

// Anything about a particular wedding or event is a booking enquiry; general questions go to the office.
export function routeFor(who: string, hasDate: boolean): string {
  if (['couple', 'family', 'planner', 'guest'].includes(who)) return DIRECTOR_ROUTE;
  if (who === 'venue' && hasDate) return DIRECTOR_ROUTE;
  return OFFICE_ROUTE;
}
