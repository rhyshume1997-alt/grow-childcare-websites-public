// Who an enquiry goes to. Owned by the Wedding Crèche builder. SIMULATED: nothing is sent.
// Client feedback (30 Nov 2026): wedding and event booking enquiries go to the director; general enquiries go to
// the general office mailbox. The real addresses live in the shared routing table (facts/routing.yaml, lead
// owned) once they're supplied and the email service is verified. None are written here: this repository is public.
// Until the lead adds the director's route to routing.yaml, withWeddingRoutes() adds it, with no inbox.

export const DIRECTOR_ROUTE = 'wedding-director';
export const OFFICE_ROUTE = 'wedding-general';

type Route = { label: string; inbox?: string | null; status: string };
type Table = { mode: string; site: string; default: string; routes: Record<string, Route> };

export function withWeddingRoutes<T extends Table>(table: T): T {
  if (table.routes[DIRECTOR_ROUTE]) return table;
  return { ...table, routes: { ...table.routes, [DIRECTOR_ROUTE]: { label: 'the director (wedding and event bookings)', inbox: null, status: 'missing' } } };
}

// Anything about a particular wedding or event is a booking enquiry; general questions go to the office.
export function routeFor(who: string, hasDate: boolean): string {
  if (['couple', 'family', 'planner', 'guest'].includes(who)) return DIRECTOR_ROUTE;
  if (who === 'venue' && hasDate) return DIRECTOR_ROUTE;
  return OFFICE_ROUTE;
}
