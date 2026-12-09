// Prices stay out of the public site until at least one amount has been supplied (CASS_PRICING_JSON or src/data/pricing.json).
// While none has, the price table, the "What we charge" section, every link to the Prices page and its sitemap entry are left out, and the page itself is noindex.
// The review build (CASS_MARKERS=1) shows everything as before, with the gaps marked.
import pricing from '../data/pricing.json';
import { hasValue } from './markers';
export const PRICES_READY: boolean = Object.keys(pricing.rows).some((r) => Object.keys(pricing.periods).some((p) => hasValue(`pricing.rows.${r}.${p}`)));
