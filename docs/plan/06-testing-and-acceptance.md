# 06. Testing requirements and acceptance criteria

These apply to all three sites. Gates run in CI on every PR and on `main`. A failing gate blocks merge.

**Tested viewports:** 390x844 (phone), 768x1024 (tablet) and 1280x800 (desktop). **Tested pages:** every route in each app's sitemap, plus 404 and the enquiry success and error states.

## 1. Design quality (Impeccable 4.12.0, pinned)

- Command, per page and viewport, against the built preview:
  `impeccable detect --json --report-unused-ignores --viewport <WxH> <url>`
- **Pass, for each page and viewport:**
  - at most **7 findings in total**, counting error, warning and advisory
  - **0 findings at `error` severity**, which is how this plan defines "serious"
  - no unused ignores
- **Transparency run:** CI also runs `impeccable detect --json --no-config --viewport <WxH> <url>` and stores the raw count next to the configured count. Any gap between the two must be explained by a row in `docs/exceptions.md`.
- **Exceptions:** only through `impeccable ignores add-value <rule> <value> --file <glob> --reason "<why>"`. Each one also gets a row in `docs/exceptions.md` (rule, page, viewport, reason, who approved, date). **Never disable a rule globally to get a pass.** Never use `--no-advisory` or `--scope` in the gate.
- **Overlay inspection:** a person runs the Impeccable Chrome extension on each preview page at phone and desktop widths, using a real browser. It can't run in a headless container. Screenshots and a short note go into `docs/reviews/<site>-<date>.md`.
- Environment for every run: `IMPECCABLE_NO_TELEMETRY=1`. Live mode only with `IMPECCABLE_LIVE_COPY_AGENT=chat` or `off`.

## 2. Accessibility (WCAG 2.2 AA)

- `@axe-core/playwright` on every page and viewport: **0 serious or critical violations.** Moderate and minor ones are listed in the PR.
- Playwright keyboard journeys, per site:
  - Tab through the page, skip link first, with a visible focus indicator throughout.
  - Open and close every disclosure (the seating board cards, the CASS service sections).
  - Complete the enquiry form, including the error states.
  - The lanyard can be reached, and its content read, without drag.
- Reduced motion: emulate `prefers-reduced-motion: reduce`. Assert there are no transform or opacity transitions on interactive components, and that all content is visible.
- No JavaScript: run each page with JS disabled. All content is visible, navigation works, and the form either submits or shows the phone and email fallback.
- Manual check before launch: VoiceOver on iOS Safari and NVDA on Windows, for the home and enquiry pages of each site.

## 3. Performance (mobile, Lighthouse CI)

- **Budgets:**
  - LCP 2.5s or less
  - CLS 0.1 or less
  - TBT 200ms or less
  - Lighthouse Performance 90 or more on mobile emulation
  - Under 100 KB of JavaScript (compressed) per page, excluding the lanyard island, which has its own budget agreed once the component is seen
- Images: AVIF or WebP, with width and height set, and lazy loading below the fold. Fonts: self-hosted, subset, `font-display: swap`.

## 4. SEO checks (scripted, against the build output)

- Every indexable page has a unique `<title>` and meta description, one `<h1>`, an absolute self-referencing canonical on the site's origin, and `lang="en-GB"`.
- `sitemap.xml` lists exactly the indexable pages. No noindexed, redirected or 404 URLs.
- `robots.txt` is valid. Production allows crawling and references the sitemap. Previews use `Disallow: /`, with an `X-Robots-Tag: noindex` header on all responses.
- JSON-LD parses, and each type has its required properties. No `Review` or `AggregateRating` markup without approval.
- No broken internal links. Cross-site links resolve against `@lm/config`.
- **Redirect tests (CASS and Grow):** every URL in the captured baseline returns 200, or a single-hop 301 to its mapped target.

## 5. Content and facts

- **Copy lint:**
  - Fails on em dashes (U+2014).
  - Fails on American spellings from a maintained list (color, organize, center, and so on, with code and CSS ignored).
  - Fails on a banned filler list ("world-class", "unparalleled", "cutting-edge", "one-stop", and so on).
  - Flags sentences over 25 words for review.
- **Facts guard:** a production-mode build fails if any `<Fact>` resolves to a status other than `verified`, or if any placeholder text remains.
- **Comparative claims:** a reviewer checks there's no wording that implies other providers are unqualified.

## 6. Enquiry and email

- Unit tests (`node --test` or Vitest), with `fetch` mocked:
  - honeypot
  - rate limit
  - Turnstile failing closed (no secret, no token, provider down)
  - field validation
  - spam quarantine
  - every route in the routing table, plus the fallback route
  - the acknowledgement contains the "not a booking confirmation" sentence
  - no sensitive fields accepted
- Mock mode is asserted to make no network call.
- **If automatic follow-up is ever approved,** these tests are added before it ships:
  - cancel link
  - cancel when staff reply or mark it handled
  - global kill switch
  - no duplicate sends on retry

## 7. Cross-browser and device

Playwright covers Chromium, WebKit and Firefox at the three viewports. Before launch, a manual check on a real iPhone and a real Android phone.

## Acceptance criteria per site (prototype stage)

A prototype is ready for client review when:

1. All automated gates in sections 1 to 6 pass on its preview.
2. Every unverified, proposed or missing fact is visibly marked, and listed in `FACTS-NEEDED.md`.
3. Its signature interaction works by mouse, touch and keyboard, with reduced motion and with JS off:
   - Wedding Crèche: seating board and RSVP.
   - CASS: service sections, manager routing and lanyard.
   - Grow: two-route connection and growth illustration.
4. The overlay review note exists for phone and desktop.
5. The preview is protected and noindexed, and the enquiry is in mock mode.

## Acceptance criteria for launch (later, needs approval)

1. Client sign-off on content, facts, offer wording and acknowledgement emails.
2. The facts guard passes in production mode, so every fact is verified.
3. For CASS and Grow: the baseline was captured before migration, redirect tests pass, and a Search Console comparison plan is agreed (weekly for 8 weeks after launch).
4. The sending domain's SPF, DKIM and DMARC pass, and a live test enquiry per route has been received by the right person.
5. Analytics are receiving events, with no personal data.
6. A rollback plan is written down: the old site stays restorable, and the DNS change is reversible.
