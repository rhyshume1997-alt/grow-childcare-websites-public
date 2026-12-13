// Design Experiment Rev 2 (docs/EXPERIMENT-REV1.md, docs/DUAL-OFFER.md; Rev 1 was the stationery redesign): an internal design experiment, never launched. Its label shows on every page,
// every page is noindex whatever SITE_ENV says, and the enquiry form is always the simulation (no live sending, no Turnstile, no
// live calendar), whatever WEDDING_ENQUIRY_LIVE, WCS_BOOKINGS_LIVE or any other setting says at build.
export const EXPERIMENT = true;
export const EXPERIMENT_LABEL = 'Design Experiment Rev 2';
