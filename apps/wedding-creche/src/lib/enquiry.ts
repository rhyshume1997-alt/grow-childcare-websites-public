// What every enquiry form needs, worked out once: the routing table (with the director's route), the booking terms, the services
// from the menu (names only, never prices) and whether live sending is switched on.
// Booking terms render inside the React island, so they're resolved here and the production guard still applies.
// Live sending is a private build setting (WEDDING_ENQUIRY_LIVE=1, see docs/ENQUIRY-DELIVERY.md). Without it every form stays a simulation.
import { loadRouting } from '@grow/enquiry/routing';
import { resolveForRender, displayValue } from '@grow/facts';
import { withWeddingRoutes } from '../data/recipients';
import { clientSourceLabel } from './client-labels.mjs';
import { typographic } from './typography';
import { SITE_KEY } from '../site.mjs';
import { STARTER, OPTIONS } from '../data/menu';
import { MARKERS } from './markers';

export function enquiryProps() {
  const table = withWeddingRoutes(loadRouting(SITE_KEY));
  const booking = resolveForRender('wedding_creche.booking_terms');
  const bookingTerms = { text: typographic(displayValue(booking, undefined, 'Booking terms to be confirmed')), status: booking.status, flagged: MARKERS && booking.flagged, note: clientSourceLabel(booking) };
  const services: [string, string][] = [STARTER, ...OPTIONS].map((i) => [i.id, i.name]);
  const live = process.env.WEDDING_ENQUIRY_LIVE === '1';
  const ack = live && process.env.WEDDING_ENQUIRY_ACK === '1';
  // Public by design (it is in the page). Only a live form uses it: a simulation never posts, so it loads nothing from Cloudflare.
  const turnstileSiteKey = live ? (process.env.WEDDING_TURNSTILE_SITE_KEY ?? '').trim() : '';
  return { table, bookingTerms, services, live, ack, turnstileSiteKey };
}
