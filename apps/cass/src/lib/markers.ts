// The review markers: the small labels (unconfirmed, to be supplied, to be decided, photo to follow), the Annotated/Clean/Notes bar, the
// "Private prototype" strip, the footer key and the placeholder-initials note.
// They are OFF by default, so the site a visitor sees has none of them in the page at all. Build with CASS_MARKERS=1 to switch them back on for
// internal review. The facts, their statuses and FACTS-NEEDED.md are untouched either way.
export const SHOW_MARKERS = process.env.CASS_MARKERS === '1';

// A row, paragraph or list item that only holds a fact: with the markers off it is left out when the fact has no value yet, so the page has no
// empty gaps. With the markers on it always shows (as the marked gap).
import { fact } from './cass';
export const hasValue = (path: string): boolean => SHOW_MARKERS || fact(path).showValue;
