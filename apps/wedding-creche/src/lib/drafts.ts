// No visible draft wording (the Lead's design review, 8 Dec, item 5). With the review markers off (the default build), a line that
// depends on something we don't have yet is never shown as "to be confirmed" or "to be supplied":
//  - a question whose answer needs it is answered "Just ask us and we’ll talk it through.";
//  - a row in a list (a definition, a fact in a card, a row on a moment card) that needs it is left out.
// With WCS_REVIEW_MARKERS=1 everything shows as before, flagged, so the gaps stay visible to the people reviewing it.
// Nothing here invents a value: a part is "missing" when the register (or the pending list) has no value it may show.
import { resolveForRender } from '@grow/facts';
import { pendingFact } from './pendingFacts';
import { MARKERS } from './markers';
import type { Part, Rich } from '../content/site';

export const JUST_ASK = 'Just ask us and we’ll talk it through.';

export function isMissing(p: Part): boolean {
  if (typeof p === 'string') return false;
  if ('fact' in p) return !resolveForRender(p.fact).showValue;
  if ('pending' in p) return pendingFact(p.pending).value === null;
  return false;
}
export const hasMissing = (parts: Rich) => parts.some(isMissing);
/** A fact path on its own (the moment cards’ third column). */
export const factMissing = (path?: string) => !!path && !resolveForRender(path).showValue;

/** A question’s answer, or "Just ask us" when the answer needs something we don’t have yet. */
export const answer = (a: Rich): Rich => (!MARKERS && hasMissing(a) ? [JUST_ASK] : a);
/** The rows of a list, without the ones that need something we don’t have yet. */
export const shown = <T>(rows: T[], parts: (r: T) => Rich): T[] => (MARKERS ? rows : rows.filter((r) => !hasMissing(parts(r))));
