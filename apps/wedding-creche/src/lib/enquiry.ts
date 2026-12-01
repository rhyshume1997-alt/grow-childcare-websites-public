// What every enquiry form needs, worked out once: the routing table (with the director's route) and the booking terms.
// Booking terms render inside the React island, so they're resolved here and the production guard still applies.
import { loadRouting } from '@grow/enquiry/routing';
import { resolveForRender, displayValue } from '@grow/facts';
import { withWeddingRoutes } from '../data/recipients';
import { clientSourceLabel } from './client-labels.mjs';
import { typographic } from './typography';
import { SITE_KEY } from '../site.mjs';

export function enquiryProps() {
  const table = withWeddingRoutes(loadRouting(SITE_KEY));
  const booking = resolveForRender('wedding_creche.booking_terms');
  const bookingTerms = { text: typographic(displayValue(booking, undefined, 'Booking terms to be confirmed')), status: booking.status, flagged: booking.flagged, note: clientSourceLabel(booking) };
  return { table, bookingTerms };
}
