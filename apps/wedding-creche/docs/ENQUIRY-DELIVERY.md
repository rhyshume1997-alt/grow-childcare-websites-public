# Enquiry routing and live emails with Resend: built, switched off

Every enquiry form on all three versions is **simulated** unless the site is built with the settings below. With them, the same form emails each enquiry through Resend. This is the same pattern as CASS (`apps/cass/api/enquiry.mjs`). Nothing is booked and nothing is paid either way.

## Routing (Lesley, 30 Nov 2026)
| Who's enquiring | Route | Goes to |
|---|---|---|
| A couple, a guest, family helping out, a planner, or a venue with a date | `wedding-director` | **Lesley**, directly (wedding and event bookings) |
| A venue without a date, or "Other" | `wedding-general` | **the Grow Childcare office** (general enquiries) |

- The rule is `routeFor()` in `src/data/recipients.ts`. The handler works it out again on the server, from the answers, so the browser can't choose the mailbox. A test checks the two rules agree.
- The visitor-facing labels are `ROUTE_LABELS` in the same file.
- Lesley's address is never written in this repository. It's only in the private setting below.

## What is sent, and what isn't
- **One email to Lesley or the office.** It's plain text and its Reply-To is the enquirer. It carries:
  - who is enquiring;
  - the date chosen on the form or the calendar (in words), or "not fixed yet" and a rough time;
  - the venue, rough numbers, rough ages and the parts of the day;
  - the services ticked from the menu (names only, never prices);
  - the message and contact details.

  It ends: "This is an enquiry, not a booking. No date has been reserved and nothing has been paid."
- **No automatic email to the enquirer** unless `WEDDING_ENQUIRY_ACK=1`.
  - It's off by default, because anyone can post any email address to the function.
  - When it's on, the email never contains the name, the message or any answer the visitor typed.
- **Nothing is stored and nothing is logged.**
  - Analytics events carry only categories, such as the route and "simulated: false", never what was typed.
  - The handler doesn't log names, emails or messages. A test checks it logs nothing at all.
- **Never collected:** medical, support or safeguarding details.
- **Protection:**
  - a hidden anti-spam field;
  - a size limit;
  - a same-site check;
  - five enquiries per address per ten minutes (best effort);
  - **Cloudflare Turnstile**, once its two keys are set (below).

## Cloudflare Turnstile (spam check)
- **With the booking system** (docs/BOOKINGS.md, `WCS_BOOKINGS_LIVE=1`) the keys may be named `WCS_TURNSTILE_SITE_KEY` and
  `WCS_TURNSTILE_SECRET_KEY` (they win over the names below), and the check is required: without both keys every enquiry is refused.
- **On the form:** Cloudflare's Managed widget appears just above the send button, only in a live build made with `WEDDING_TURNSTILE_SITE_KEY`.
  - It loads only Cloudflare's own script, `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`. There's no package.
  - A simulated build loads nothing from Cloudflare.
  - The widget puts its token in the form as `cf-turnstile-response`.
  - Tokens work once and expire after five minutes, so the widget resets after any failed send.
  - If the check fails, or the script is blocked, the form says so in plain words and sends nothing.
- **On the server:** when `WEDDING_TURNSTILE_SECRET_KEY` is set, the function asks Cloudflare (`/turnstile/v0/siteverify`) before any email is sent.
  - The request is form-encoded (secret and response) and leaves out the visitor's IP. It has a 5-second timeout.
  - A missing or invalid token, or Cloudflare not answering, is refused with 403 (fail closed).
  - No token, IP or Cloudflare answer is stored or logged.
  - The hidden anti-spam field stays as well.
- **Without the secret,** the check is skipped, so simulated and local builds work with no keys.
- **Privacy:** Turnstile is run by Cloudflare, so the privacy notice should name Cloudflare as a provider once it's switched on.
- **No Content Security Policy exists yet.** If one is added, allow `challenges.cloudflare.com` in `script-src` and `frame-src` only.
- **Local tests** use Cloudflare's published test keys:
  - site key `1x00000000000000000000AA`;
  - secret `1x0000000000000000000000000000000AA` (passes);
  - secret `2x0000000000000000000000000000000AA` (fails).

  The real keys go only in Vercel.

## Settings (Vercel, Settings, Environment Variables, Preview environment first)
Nothing real is written in this repository.

| Setting | Value |
|---|---|
| `RESEND_API_KEY` | The Resend API key (a secret: only ever typed into Vercel) |
| `WEDDING_ENQUIRY_FROM` | `Wedding Crèche Scotland <name@your-verified-domain>`: a sender on a domain verified in Resend |
| `WEDDING_ENQUIRY_ROUTES_JSON` | One line: `{"wedding-director":"<Lesley's address>","wedding-general":"<office address>"}`. `wedding-director` is required. If `wedding-general` is left out, general enquiries go to Lesley too. No other route names are accepted |
| `WEDDING_ENQUIRY_LIVE` | `1`. This one is read twice: at **build**, where it changes the form from a simulation to the live form, and by the function. Set it last |
| `WEDDING_ENQUIRY_ACK` | Optional, off by default. `1` also sends the enquirer a short "we have it" email. It's read at build too, because it changes the note on the form. Leave it off unless Lesley wants it and accepts the misuse risk |
| `WEDDING_ENQUIRY_ORIGINS` | Optional: extra site addresses allowed to post, comma separated. The site's own address always works |
| `WEDDING_TURNSTILE_SITE_KEY` | The Turnstile site key (public, shown in the page). Read at **build**: the live form shows the check only when it's set |
| `WEDDING_TURNSTILE_SECRET_KEY` | The Turnstile secret (a secret: only ever typed into Vercel). Read by the function: every enquiry must then pass the check. Set both keys together |

- **Redeploy** after setting them. The Lead redeploys: builders don't deploy.
- **If a setting is wrong or missing:**
  - the function answers "not live" and sends nothing;
  - the form tells the visitor their enquiry wasn't sent, and nothing they typed is lost;
  - the simulated page stays the fallback.
- **Without JavaScript,** the form goes to `/enquiry-simulated`, which says nothing was sent.

## Before it can send to real people (not something the builder can do)
1. **Verify the sending domain in Resend.**
   - Resend gives SPF, DKIM and (recommended) DMARC records, and whoever controls that domain's DNS adds them.
   - No DNS has been changed.
2. **Confirm the mailboxes:** Lesley's address for `wedding-director` and the office address for `wedding-general`. Both go only into the private setting.
3. **Approve the wording.**
   - The note above the live form and the thank-you line are drafts, marked "Draft wording for your approval".
   - The privacy position is that enquiries are emailed to Lesley or the office and aren't stored on the website. Check the privacy notice says the same.
4. **Confirm Vercel picks up `apps/wedding-creche/api/`** in this Astro project. This is checked on the first test deploy, as for CASS. No adapter has been added.
5. **Send a test to yourself first:** put your own address in both routes in `WEDDING_ENQUIRY_ROUTES_JSON`.

## Tests
| Command | What it checks |
|---|---|
| `node --test apps/wedding-creche/test/enquiry-live.test.mjs` | The handler, with a fake Resend: off unless every setting is set; routing; date and services in the email; no echo in the automatic reply; validation; bot trap; origin; size; rate limit; send failures; header injection; nothing logged |
| `node --test apps/wedding-creche/test/turnstile.test.mjs` | Turnstile on the server, with a mocked fetch and Cloudflare's test secrets: pass, fail, missing token, no secret, siteverify down. It's asked before any email, with no remote IP, and nothing is logged |
| `node --test apps/wedding-creche/test/enquiry-live-build.test.mjs` | Two temporary live builds. **Without Turnstile keys:** the live form on every version; no key, setting name or mailbox in any built file; the date and services posted to a mocked handler; the failure message; nothing loaded from Cloudflare. **With the test site key:** Cloudflare's script loaded once, explicitly; the token sent; the widget reset after a failed send; a plain message when the script is blocked |
| `tests/lesley.spec.mjs` (section 9) | The handler's lists and routing rule match the form, the menu and `recipients.ts` |

## Payment
There's no online payment anywhere, and (8 Dec) the site says nothing about how or when to pay.
