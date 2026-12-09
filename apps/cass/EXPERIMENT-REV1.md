# CASS Design Experiment Rev 1

Internal only. Branch `cass/experiment-rev1`, based on `cass/options` at 16d9605. Not for the public, not for Lesley's review link. `cass/options` is untouched.

Direction: "A familiar place for your child to grow". Quiet, editorial, readable. Palette kept but with no orange (linen, paper, fern, olive, forest, ink). No new fonts, no new packages, no new images.

## Safety (hard rules, all tested)

- Every page carries a small "Design Experiment Rev 1" strip at the top.
- `noindex, nofollow` meta on every page, `X-Robots-Tag: noindex, nofollow, noarchive` on every path and host, `robots.txt` disallows everything on every host, and the sitemap lists no page (so `pnpm check` agrees that nothing is indexable).
- Enquiries are simulated **in code**, whatever the environment says: `EXPERIMENT_HARD_SIMULATED = true` in `api/enquiry.mjs` (`readSettings` returns not-live, `handle` answers 503 before reading the body, no network call is made), and `ContactSection.astro` no longer reads any environment variable. `test/experiment-simulated.test.mjs` proves it, including a real build with every live setting switched on (dummy values).
- The live-enquiry test file `enquiry-live.test.mjs` and the two live build-switch tests were removed on this branch because the live path is deliberately unreachable here.

## What changed (Designed version home and inner pages only)

- Hero: a large readable headline beside the welcome and the two actions, the fountain photo whole on a paper mat below it.
- "Find your school": a forest band right under the hero. The ten schools are links; each goes straight to the service that covers it.
- What we do: three editorial rows (number, text, photo) with thin rules. Photos are already-approved ones, shown whole.
- Meet the people: a letter-style block (no photo is approved, so none is shown).
- Our services: numbered rows on thin rules, same accordions and deep links as before.
- "Three steps to get in touch": a written journey (new wayfinding text, see below).
- Parent comments: large quotes on a rule, no boxes. Life at CASS: an even grid of the other five photos.
- Enquiry: a forest band with the form on a paper panel (full width on phones).
- Inner pages: big plain heading on linen with a thin rule. "On this page" and "Go to your service" links are plain text links.
- Craft: press feedback `scale(0.97)`, no `transition: all`, hover only on hover-capable pointers, reduced motion respected, equal heights in a row, 80px section rhythm on desktop and 48px on phones.

## What was kept

All of today's launch-clean copy, order and facts; hidden facts stay hidden (prices page, team photo and names, placeholder initials on parent comments). Plain and Mix still build and still redirect to Designed. The five page URLs and the FAQ are unchanged.

## New wording (wayfinding only, no claims)

- Finder: "Find your school", "Choose your school to go straight to the service that covers it.", "{service} service" under each school.
- Steps: "Three steps to get in touch"; "Find your service", "Look at your service", "Call us, or send an enquiry" with a short line and a link each.
- Header button "Enquire" and hero button labels "Find your service" / "Get in touch".

## Outstanding

- The lanyard is not in today's copy, so it is not brought back.
- No per-service photos are approved, so services have no photos; the three What we do photos carry captions saying what they show.
- Team photo and staff names are not approved. Testimonial initials A.B. to G.H. are still placeholders. The Prices page is still hidden.
- Playbook section 11: the walking bus, Healthy Eating in Schools, Setting the Table with allergies, "How do I book a place?" and "no registration or amendment fees" are already in the FAQ (the booking answer is short). Moving the fee wording into a fees section waits for the Prices page. Anything else in section 11 that is not in today's copy was not written.
- Impeccable reports one `cream-palette` advisory per page-viewport. That is the owner's linen, counted rather than ignored (30 findings, 0 errors).
- Mobile home is about 19,000px tall at 360 wide, similar to the current page.

## Tests

See the handover report. Run suites with `--test-concurrency=1`: several test files run a real `astro build` in the same folder and race each other when run in parallel.

Evidence: `evidence/experiment-rev1/` holds a small current-vs-experiment pair for the top of the home page at 1440 and 390.
