// DESIGN EXPERIMENT REV 1 (branch cass/experiment-rev1). Everything that makes this branch an internal-only experiment lives here or is read from here:
// the label every page shows, and the rule that no page, on any host, may be indexed. See test/experiment-simulated.test.mjs.
export const EXPERIMENT_LABEL = 'Design Experiment Rev 1';
// Robots rule served as /robots.txt on every host, whatever SITE_ENV says (the shared helper would allow crawling in a production build).
export const EXPERIMENT_ROBOTS_TXT = 'User-agent: *\nDisallow: /\n';
