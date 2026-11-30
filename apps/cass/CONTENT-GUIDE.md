# Content guide: how to update the CASS site

There is no admin area and no CMS. Everything a person is likely to change lives in a few plain files under `src/data/`, and the site rebuilds from them. Nothing in them needs code knowledge, and the build checks the rules for you.

| To change | Edit | Notes |
|---|---|---|
| Opening times, service names, schools covered, venues, addresses, phone numbers, managers | `facts/business.yaml` under `cass.directory` (owned by the technical lead) | One register for the whole site. Each value has a status and a source. Change the status to `verified` only when CASS has confirmed it |
| School collection wording, the journey steps, the Life at CASS intro, the Grow family wording, the snack and registration answers | `src/data/local-facts.json` | Each entry is `{ value, status, source }`. Start as `unverified`. Set `verified` only once CASS has confirmed it. `null` with `missing` means "to be supplied" and shows a marked gap |
| Opening times, per service options, registered capacities, walking buses, the offer wording, the history and the Care Inspectorate introduction | `src/data/local-facts.json` (`hours`, `svc.<service>`, `school_run`, `offer`, `trust`) | Client supplied from the family handbook on 30 Nov 2026 and marked unconfirmed until checked against official records. `svc.<id>.offers` wins over the register's list, so a service only shows the options it runs |
| Charges and the dates they apply from | `src/data/pricing.json` | Two columns, current and revised (from January 2027). Every amount starts as a gap. See Pricing below |
| The six manager profiles | `src/data/managers.json` | name, role, intro, photo and approver per service. See Managers below |
| Care Inspectorate report links | `src/data/inspections.json` | One row per service. See Care Inspectorate below |
| Photographs | `src/data/photos.json` | See below |
| Links to Grow Childcare and Wedding Crèche Scotland | `src/data/family.json` | `href` is the protected preview address for now. Change it when a domain is confirmed. `null` shows "address to be confirmed" and no link |
| Which mailbox an enquiry goes to | `facts/routing.yaml` (technical lead) | The service chosen in the form picks the mailbox. Sending is simulated until the owner says otherwise |

## Photographs

Each slot in `photos.json` is one frame on the page. A frame is a clearly marked placeholder until it has all of these: `src`, `alt`, `caption` and `approvedBy`.

1. Put the image in `apps/cass/public/photos/`. Use landscape 4:3 (for example 1600 by 1200). Keep it under 400 KB.
2. Set `src` (for example `/photos/baking.jpg`), `alt` (what it shows, for someone who cannot see it), `caption` (short and plain) and `approvedBy` (who at CASS approved it).
3. Leave `showsChildren` as `false`. **The client does not want children in website photographs.** Use empty rooms, equipment, finished work, food and outdoor space. The build refuses a photograph that is marked as showing children.
4. Each placeholder has a `brief` that describes the photograph to take. Keep it or delete it once the real photograph is in.

Borders, cream surrounds, proportions and captions are set in one place (`src/components/Photo.astro` and `.photo*` in `site.css`), so every frame looks the same. Frames do not round, cast shadows or animate.

## Pricing

`pricing.json` holds one cell per session type and period (`current`, `revised`). Each cell is a fact: set `value` to the amount as it should read (including the pound sign), set `status` to `unverified` until CASS has signed it off and then `verified`, and fill `source`. The effective dates are in `periods` (`revised` is January 2027, unconfirmed). Rename a row label or add a row by copying an existing one. **The repository is public, so enter amounts only once the owner has approved publishing them.** A production build stops while any shown amount is not verified.

## Managers

`managers.json` has a profile for each service. Leave a profile empty until CASS approves it. To add one: put a square portrait with no one else in it in `apps/cass/public/staff/`, then set `photo` (for example `/staff/jo.jpg`), `name`, `intro` (one or two sentences for the back of the badge), `role` (the approved management role) and `approvedBy`. The badge front shows the photograph, the name and "Click or tap for details". The back shows the role, the service and the introduction. The build refuses a profile with content but no approver. The contact list under the badges reads the same file.

## Care Inspectorate

`inspections.json` has a row per service. To add a verified link: set `reportUrl` to the inspection report page on the Care Inspectorate website, `checkedBy` (who at CASS confirmed it is the right service) and `checkedOn`. The build refuses a link to any other website, or a link without a checker and a date. Do not copy ratings, grades or quotations: link to the report only. There are no review widgets, star ratings or testimonials on this site, by the client's choice.

## Rules the build enforces

- A production build stops while any shown fact (register or local) is not verified. The preview shows marks instead: a dotted underline (unconfirmed), or a chip (to be decided, to be supplied).
- Nothing about prices, deposits, contracts or private notes belongs in these files. The repository is public.
- No emails are written into pages: they come from the routing file.
- Famly stays a plain link to the existing enquiry form. There is no Famly integration.

## Before publishing a change

```bash
pnpm build:cass
node --test apps/cass/test/*.test.mjs
```
