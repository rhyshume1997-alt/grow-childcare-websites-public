# Content guide: how to update the CASS site

There is no admin area and no CMS. Everything a person is likely to change lives in a few plain files under `src/data/`, and the site rebuilds from them. Nothing in them needs code knowledge, and the build checks the rules for you.

| To change | Edit | Notes |
|---|---|---|
| Opening times, service names, schools covered, venues, addresses, phone numbers | `facts/business.yaml` under `cass.directory` (owned by the technical lead) | One register for the whole site. Each value has a status and a source. Change the status to `verified` only when CASS has confirmed it |
| The home page words (welcome, What we do, Meet the people behind CASS, Part of the Grow Childcare family, Get in touch), the service invitation line, the closed days, the school run, snack and registration answers | `src/data/local-facts.json` (`home`, `what`, `team`, `services`, `contact`, `family`, `holiday`, `journey`, `faq`) | Each entry is `{ value, status, source }`. The home copy is the wording Rhys approved on 2 Dec 2026 and is kept word for word. Start as `unverified`. Set `verified` only once CASS confirms it |
| Opening times, per service options, registered capacities, walking buses and the company note | `src/data/local-facts.json` (`hours`, `svc.<service>`, `school_run`, `offer`, `trust.company`) | Client supplied from the family handbook, so they start unconfirmed. Times are written 7.30am style |
| Charges and the dates they apply from | `src/data/pricing.json` or the private build setting | Two columns, current and January increase (from January 2027). Every amount starts as a gap. See Pricing below |
| Parent comments | `src/data/testimonials.json` | Each comment is `{ text, approvedBy, initials, service }`. Only `text` and `approvedBy` are required. The parents' own words are kept as sent, with their initials under them. No names. See Parent comments below |
| Care Inspectorate registration numbers and report links | `src/data/inspections.json` | One row per service: `registrationNumber`, and an optional `reportUrl`. See Care Inspectorate below |
| Photographs | `src/data/photos.json` | See below |
| Links to Grow Childcare and Wedding Crèche Scotland | `src/data/family.json` | `href` is the protected preview address for now. Change it when a domain is confirmed. `null` shows "address to be confirmed" and no link |
| Which mailbox an enquiry goes to | `src/data/enquiry-routing.json` (general enquiries) and `facts/routing.yaml` (each service, technical lead) | The service chosen in the form picks the mailbox. General enquiries go to Lesley (the mailbox is not shown on any page). Sending is simulated until the owner says otherwise. See Enquiry routing below |
| The Meet your team photograph and line | `src/data/photos.json` (slot `team-photo`) and `src/data/local-facts.json` (`team.line`) | One group photograph, only staff who agree, no children. No names, roles or bios anywhere |

## Photographs

Each slot in `photos.json` is one frame on the page. A frame is a clearly marked placeholder until it has all of these: `src`, `alt`, `caption` and `approvedBy`.

1. Put the image in `apps/cass/public/photos/`. Use landscape 4:3 (for example 1600 by 1200). Keep it under 400 KB.
2. Set `src` (for example `/photos/baking.jpg`), `alt` (what it shows, for someone who cannot see it), `caption` (short and plain) and `approvedBy` (who at CASS approved it).
3. Leave `showsChildren` as `false`. **The client does not want children in website photographs.** Use empty rooms, equipment, finished work, food and outdoor space. The build refuses a photograph that is marked as showing children.
4. Each placeholder has a `brief` that describes the photograph to take. Keep it or delete it once the real photograph is in.

Borders, cream surrounds, proportions and captions are set in one place (`src/components/Photo.astro` and `.photo*` in `site.css`), so every frame looks the same. Frames do not round, cast shadows or animate.

## Pricing (editable, with the dates they apply from)

`src/data/pricing.json` holds the five session types and two columns: **Current charges** and **January increase** (the effective date, "January 2027", is in `periods`). Every amount starts empty and shows as "to be supplied" on the prices page in all three versions. **Real prices are not in this repository.**

### How to update prices later, step by step (free)

There are two free ways. Pick one.

**A. Keep the amounts out of the repository (recommended until the owner approves publishing them).**
1. Write the amounts in a small piece of text, for example `{"rows":{"breakfast":{"current":"£0.00","revised":"£0.00"}},"effective":{"current":"1 September 2026"}}` (use the real figures; row names are `breakfast`, `after_school`, `holiday_short`, `holiday_full_term`, `holiday_full_non_term`; periods are `current` and `revised`).
2. Put it in the private build setting `CASS_PRICING_JSON` on the existing preview project. Nothing is written to any file in the repository.
3. Rebuild. Each amount shows "unconfirmed" until it is given a source and status `verified` (a value can be `{ "value": "£0.00", "status": "verified", "source": "Signed off by CASS on 1 Dec" }`).
4. A mistake (an unknown row, an unknown period, bad JSON) stops the build with a plain message and changes nothing.

**B. Edit the file (only once the owner has approved publishing prices in the public repository).**
1. Sign in to GitHub, open `apps/cass/src/data/pricing.json` and press the pencil icon (Edit this file).
2. Set `approvedForRepo` to `true`. Then for each price set `value` (for example `"£0.00"`), `status` (`unverified` until signed off, then `verified`) and `source` (who supplied it and when).
3. Commit. The build checks every cell and stops with a plain message if something is wrong (a value with status `missing`, a missing source, amounts with `approvedForRepo` still `false`).

### Login options and cost (nothing paid has been built)

| Option | Cost | What it means |
|---|---|---|
| GitHub Free account, added as a collaborator on the public repository | **£0 / $0** | Edit the file in the browser as in B. GitHub's free plan allows unlimited collaborators on public repositories. The cheapest real login. Amounts typed here are public |
| The private build setting (A) | **£0** | No login for Lesley: the owner or the lead sets the value. Amounts never appear in the repository. Vercel's Hobby plan is free for one user. A second person logging in to Vercel needs a Pro seat: $20 per month platform fee (includes one deploying seat) and $20 per month for each extra seat |
| TinaCMS Cloud | $0 for up to 2 users, then $24 per project per month | Forms instead of raw JSON, but it needs building and connecting: not built |
| Decap CMS | $0 for the software | Needs a small login service for GitHub (a separate serverless function): not built |

Costs are from the suppliers' public pricing pages and can change: check before relying on them.

## Enquiry routing and live emails with Resend

Out of the box the form is a **simulation**: nothing is sent or saved, and the page says so. Live emails are built and tested, and switched **off**. They go through Resend (you have Pro) using one Vercel function, `api/enquiry.mjs`. It checks the message, emails the route's mailbox (Reply-To is the parent, so the team can just reply). It can also send the parent one short "we have it" email (it never contains their name or message), but that is **off** unless you set `CASS_ENQUIRY_ACK=1`: anyone can post any address to the function, so an automatic email to that address could be misused to send text to strangers from your domain. It stores nothing and logs no names, emails or messages.

Nothing real is written in this repository. To switch it on, in the CASS project on Vercel (Settings, Environment Variables, for the Preview environment first), set:

| Setting | Value |
|---|---|
| `RESEND_API_KEY` | The Resend API key (a secret: only ever typed into Vercel) |
| `CASS_ENQUIRY_FROM` | `Clarkston After School <name@your-verified-domain>`: a sender on a domain verified in Resend |
| `CASS_ENQUIRY_ROUTES_JSON` | One line: `{"cass-general":"<Lesley's mailbox>","riverside":"<address>","carlibar":"<address>","netherlee":"<address>","st-clares-and-calderwood-lodge":"<address>","eaglesham":"<address>","giffnock":"<address>","holiday-club":"<address>"}`. `cass-general` is required. A service left out goes to `cass-general`. There is no recruitment route |
| `CASS_ENQUIRY_LIVE` | `1`. This one is read twice: at **build** (it changes the form from "Send enquiry (simulation)" to "Send enquiry") and by the function. Set it last |
| `CASS_ENQUIRY_ACK` | Optional, off by default. `1` also sends the parent a short "we have it" email. Read at build too (it changes the wording on the form). Leave it off unless the team wants it and accepts the misuse risk |
| `CASS_TURNSTILE_SITE_KEY` | Required when `CASS_ENQUIRY_LIVE` is `1`. The public Cloudflare Turnstile site key. Read when the site is built (in a live build it makes the form show the Turnstile check, Managed) and by the function. Only Cloudflare's own script is loaded, and only then |
| `CASS_TURNSTILE_SECRET_KEY` | Required when `CASS_ENQUIRY_LIVE` is `1`. Secret. The function checks every post's token with Cloudflare before any email and refuses (403) if the token is missing, wrong or Cloudflare cannot be reached. Fails closed: if this or the site key is missing while the live switch is on, nothing is sent and the function answers 503 `turnstile_not_configured` (the form tells the visitor to call their service). Nothing is stored or logged, and the visitor's address is never sent to Cloudflare |
| `CASS_ENQUIRY_ORIGINS` | Optional: extra site addresses allowed to post, comma separated. The site's own address always works |

Then redeploy. A wrong or missing setting makes the function answer "not live" and send nothing, and the form tells the visitor their enquiry was not sent and points them to call their service. The simulated page stays the fallback.

**Before it can send to real people (not something the builder can do):**
1. **Verify the sending domain in Resend.** Resend gives SPF, DKIM and (we recommend) DMARC records. Whoever controls that domain's DNS adds them. The builder has not changed and will not change any DNS.
2. **Decide the sender address and confirm Lesley's mailbox** (the general route). The service mailboxes are in `facts/routing.yaml`.
3. **Approve the wording** the live form shows (the note above the form and the "Thank you" message are drafts, marked "Draft wording for your approval") and the privacy position: names and emails are emailed to CASS and are not stored on the site. Check the privacy notice says the same.
4. The built-in protection is a hidden field, a size limit, a same-site check and five enquiries per address per ten minutes (best effort), plus Cloudflare Turnstile when its two settings are set. This site has no Content Security Policy today. If one is added, allow `https://challenges.cloudflare.com` in `script-src` and `frame-src`, and in `connect-src` if the check needs it. To test locally use Cloudflare's published test keys (a site key starting `1x00000` and secrets `1x0000...AA` always pass, `2x0000...AA` always fail), never real ones.
5. Vercel must pick up `apps/cass/api/` in this Astro project. This is confirmed on the first test deploy: no adapter is added.
6. Send a test to yourself first: put your own address in every route in `CASS_ENQUIRY_ROUTES_JSON`.

## Meet your team

One section, one photograph, one warm line. There are no names, roles, bios, social details or per person cards, anywhere on CASS. To add the photograph: put the file in `apps/cass/public/photos/`, then fill `src`, `alt`, `caption` and `approvedBy` on the `team-photo` slot in `photos.json`. Only staff who have agreed to be in it, and no children. Until all four are set the frame shows a marked placeholder. The line under the heading is `team.line` in `local-facts.json`.

## Contact

The wording beside the enquiry form ("For general enquiries, please select from our dropdown menu...") is in `src/components/ContactSection.astro` and is Rhys's, to be used as written. The service emails shown on the Contact and Our services pages come from the register, but they are never written into the page source: `src/components/EmailLink.astro` encodes them and `src/scripts/enhance.ts` puts the link together in the browser. With scripting off, a link to the enquiry form for that service shows instead.

Each service has a **Call** button with that setting's own mobile number (from the facts register). The general route is chosen from the form's dropdown (the old "A general question" line is gone; the FAQ link on the home page still opens the form on the general route). No general mobile number and no personal mobile number is shown anywhere. Famly is not linked anywhere. The general route's mailbox is held in `enquiry-routing.json` and is never written into a page: the form only says where a message would go. Recruitment is not on CASS: the footer carries one small "Looking for work? See Grow Childcare" link, whose address is `growHref` in `family.json`.

## Parent comments

Comments are shown in the parents' own words, word for word, with the parent's initials under them. Add each one to `testimonials.json` as `{ "text": "...", "approvedBy": "who at CASS approved it", "initials": "J.M.", "service": "Carlibar" }`. Only `text` and `approvedBy` are required. Until a comment has `initials` it shows an obviously fake placeholder pair (A.B., C.D., E.F., G.H., set in `Testimonials.astro`) and one preview note, "Placeholder initials: confirm with CASS before publishing live." (shown in Annotated, hidden in Clean). Real initials in `testimonials.json` replace the placeholders; the note goes when none are left. There is no field for a name and the build refuses one. Record the approver by first name only (the format is checked), so no surname goes into the public repository.

**Placeholder initials.** Initials are always shown under each comment (there is no Without/With switch any more). No real parent initials are known yet (Lesley's emails say the comments are anonymous), so each comment shows a placeholder pair that cannot be mistaken for a real parent. Add real initials only from what Lesley or the evaluation forms give, never guess them.

The four comments from the old website are kept under `parked` and are not shown, because they use several exclamation marks and the pages keep to one. Move one into `quotes` to use it. A comment saying CASS is better than a previous provider is not used anywhere.

## The photographs

`photos.json` has the slots. A photograph shows only when every field is filled in (`src`, `alt`, `caption`, `approvedBy`); until then the frame is a marked placeholder that keeps its photo idea. Eight real photographs from the current CASS website are in `apps/cass/public/photos/` and shown in Life at CASS on Mix and Designed (Plain keeps its placeholders), whole (never cropped), in a Polaroid-style frame: a white border, thicker at the bottom where the caption sits, a soft shadow, and a very small tilt on desktop only (none on phones). Three of them also appear on the holiday club page. The ninth (the children at the fountain) is the `hero` slot: a wide, scenic crop with the children in it, shown full width under the opening words on the home page and faded into the page colour at the top and bottom. Several show children: Rhys and Lesley have approved them. To add one: put the file in `apps/cass/public/photos/` (strip the camera data, about 1000 px on the long side, under about 300 KB), then add a slot with its real `width` and `height`. Photographs load lazily, so the top of each page is not held up. 

## Care Inspectorate

`inspections.json` has a row per service. `registrationNumber` is the Care Inspectorate registration number shown in that service's section. The six numbers come from the current CASS website and stay `unverified` until CASS checks them against the Care Inspectorate register. To add a verified report link: set `reportUrl` to the inspection report page on the Care Inspectorate website, `checkedBy` (who at CASS confirmed it is the right service) and `checkedOn`. The build refuses a link to any other website, or a link without a checker and a date. Do not copy ratings, grades or quotations: link to the report only. There are no review widgets, star ratings or testimonials on this site, by the client's choice.

## Rules the build enforces

- A production build stops while any shown fact (register or local) is not verified. The preview shows marks instead: a small pill (unconfirmed, to be decided, to be supplied). The preview bar's Markers switch (Annotated, Clean, Notes) shows them, hides them all, or adds the reason to each.
- Nothing about prices, deposits, contracts or private notes belongs in these files. The repository is public.
- No emails are written into pages: they come from the routing file.
- Famly is not used or linked anywhere on CASS.

## Before publishing a change

```bash
pnpm build:cass
node --test apps/cass/test/*.test.mjs
```

## Showing the review markers again

The site builds clean by default (no markers bar, no unconfirmed or to be supplied tags, no notes). To see them for an internal review, build with `CASS_MARKERS=1 pnpm build:cass`. FACTS-NEEDED.md still lists every fact CASS has to confirm.
