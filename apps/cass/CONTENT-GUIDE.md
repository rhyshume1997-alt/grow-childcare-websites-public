# Content guide: how to update the CASS site

There is no admin area and no CMS. Everything a person is likely to change lives in a few plain files under `src/data/`, and the site rebuilds from them. Nothing in them needs code knowledge, and the build checks the rules for you.

| To change | Edit | Notes |
|---|---|---|
| Opening times, service names, schools covered, venues, addresses, phone numbers, managers | `facts/business.yaml` under `cass.directory` (owned by the technical lead) | One register for the whole site. Each value has a status and a source. Change the status to `verified` only when CASS has confirmed it |
| School collection wording, the journey steps, the Life at CASS intro, the Grow family wording, the snack and registration answers | `src/data/local-facts.json` | Each entry is `{ value, status, source }`. Start as `unverified`. Set `verified` only once CASS has confirmed it. `null` with `missing` means "to be supplied" and shows a marked gap |
| Opening times, per service options, registered capacities, walking buses, the offer wording, the history and the Care Inspectorate introduction | `src/data/local-facts.json` (`hours`, `svc.<service>`, `school_run`, `offer`, `trust`) | Client supplied from the family handbook on 30 Nov 2026 and marked unconfirmed until checked against official records. `svc.<id>.offers` wins over the register's list, so a service only shows the options it runs |
| Charges and the dates they apply from | `src/data/pricing.json` or the private build setting | Two columns, current and January increase (from January 2027). Every amount starts as a gap. See Pricing below |
| The six manager profiles | `src/data/managers.json` | name, role, intro, photo and approver per service. See Managers below |
| Care Inspectorate report links | `src/data/inspections.json` | One row per service. See Care Inspectorate below |
| Photographs | `src/data/photos.json` | See below |
| Links to Grow Childcare and Wedding Crèche Scotland | `src/data/family.json` | `href` is the protected preview address for now. Change it when a domain is confirmed. `null` shows "address to be confirmed" and no link |
| Which mailbox an enquiry goes to | `src/data/enquiry-routing.json` (general enquiries) and `facts/routing.yaml` (each service, technical lead) | The service chosen in the form picks the mailbox. General enquiries go to hello@growchildcare.co.uk. Sending is simulated until the owner says otherwise. See Enquiry routing below |
| The team and how the service runs | `src/data/team.json` | One entry per role from the Family Handbook, in your own words. Do not copy the handbook into the repository |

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

## Enquiry routing (simulated, ready to switch on)

`src/data/enquiry-routing.json` says where general enquiries go (`hello@growchildcare.co.uk`, unconfirmed). Each service enquiry goes to that service's own mailbox from the facts register. This site is for customers, so there is **no recruitment, HR or training route**. The form validates (name, email, message length), shows a simulated success naming where the enquiry would go, and shows a clear "nothing was sent" message if anything unexpected fails. **Nothing is ever sent.** The `delivery` block lists the sending settings still to be supplied (host, port, secure, from address and name); the user name and password are never written in the repository but set as private settings (`SMTP_USER`, `SMTP_PASS`) when sending is switched on. The build refuses any mode other than `simulated`. Switching on is a separate piece of work for the technical lead; the steps are in the file.

## Managers

`managers.json` has a profile for each service. Leave a profile empty until CASS approves it. To add one: put a square portrait with no one else in it in `apps/cass/public/staff/`, then set `photo` (for example `/staff/jo.jpg`), `name`, `intro` (one or two sentences for the back of the badge), `role` (the approved management role) and `approvedBy`. The badge front shows the photograph, the name and "Click or tap for details". The back shows the role, the service and the introduction. The build refuses a profile with content but no approver. The contact list under the badges reads the same file.

## Staff names and roles (a private setting, nothing real in this repository)

The repository is public, so real staff names are never written in it. They are supplied as the private build setting **`CASS_STAFF_JSON`**, in the same way as the prices (`CASS_PRICING_JSON`). The value is one line of JSON:

```
{"managers":{"riverside":{"name":"First Last"},"carlibar":{"name":"First Last"},"netherlee":{"name":"First Last"},"st-clares-and-calderwood-lodge":{"name":"First Last"},"eaglesham":{"name":"First Last"},"giffnock":{"name":"First Last"}},"central":[{"name":"First Last","title":"Owner and director","does":"One plain line about what they do.","audience":["cass"]},{"name":"First Last","title":"Office manager","does":"One plain line.","email":"office@example.org","audience":["cass"],"enquiries":true},{"name":"First Last","title":"HR and Training Manager","email":"people@example.org","audience":["grow"]}]}
```

- **managers:** keyed by service (`riverside`, `carlibar`, `netherlee`, `st-clares-and-calderwood-lodge`, `eaglesham`, `giffnock`). Each has a `name` and, optionally, a `role` (it defaults to "Service manager"). A service you leave out keeps its placeholder ("Name to be supplied").
- **central:** the office and central team. Each has a `name`, a `title`, an optional one line `does`, an optional `email` and an `audience`: a list of `"cass"` and/or `"grow"`. **Only people whose audience includes `"cass"` are shown on this site.** Put the HR and recruitment contact as `["grow"]` so it never appears here (this site is for customers only). `"enquiries": true` marks the one person shown as the first point of contact on the contact page.
- **Never loaded this way:** photographs, introductions and quotes. The build refuses `photo`, `image`, `intro`, `bio` and `quote`. Those are added later, with CASS's approval, in `src/data/managers.json` and `photos.json`. Until then each badge shows a silhouette marked "No photo" and "Introduction to be supplied by CASS."
- **Who must not be in it:** anyone who is not for the public customer site, for example the finance officer.
- **Where it shows:** the staff badges (Designed and Mix), the "Contact a manager" list, the Our services page, a short "The office team" list under the managers, and a "First point of contact" line on the contact page, in all three versions. The email in `central` is checked but not printed on this site.
- **Setting it:** on the Vercel project, Settings, Environment Variables, add `CASS_STAFF_JSON` for the Preview environment with the one line as its value, then redeploy. With the setting absent, or empty, the site shows the placeholders and the build passes.
- **A mistake stops the build** with a plain message that says what is wrong (an unknown service, a name with odd characters, a bad email address, two enquiries contacts, a refused field). The test `apps/cass/test/staff.test.mjs` shows each one.

## Care Inspectorate

`inspections.json` has a row per service. To add a verified link: set `reportUrl` to the inspection report page on the Care Inspectorate website, `checkedBy` (who at CASS confirmed it is the right service) and `checkedOn`. The build refuses a link to any other website, or a link without a checker and a date. Do not copy ratings, grades or quotations: link to the report only. There are no review widgets, star ratings or testimonials on this site, by the client's choice.

## Rules the build enforces

- A production build stops while any shown fact (register or local) is not verified. The preview shows marks instead: a small pill (unconfirmed, to be decided, to be supplied). The preview bar's Markers switch (Annotated, Clean, Notes) shows them, hides them all, or adds the reason to each.
- Nothing about prices, deposits, contracts or private notes belongs in these files. The repository is public.
- No emails are written into pages: they come from the routing file.
- Famly stays a plain link to the existing enquiry form. There is no Famly integration.

## Before publishing a change

```bash
pnpm build:cass
node --test apps/cass/test/*.test.mjs
```
