// Public availability: a date and one of three states, nothing else. No names, venues, times or event details
// ever go in the data, because it's published with the site. See docs/availability.md for how it's maintained.
import data from '../data/availability.json';

export type DayState = 'available' | 'unavailable' | 'unconfirmed';

export const AVAILABILITY_IS_SAMPLE: boolean = data.sample;
export const STATE_LABELS: Record<DayState, string> = {
  available: 'Available for enquiry',
  unavailable: 'Unavailable',
  unconfirmed: 'Availability unconfirmed',
};

const dates = data.dates as Record<string, DayState>;

// ISO date (yyyy-mm-dd) in local time, without time-zone surprises.
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function stateFor(day: string): DayState {
  if (dates[day]) return dates[day];
  if (day > data.horizon) return 'unconfirmed'; // beyond the published horizon, nothing is known yet
  return data.default as DayState;
}
