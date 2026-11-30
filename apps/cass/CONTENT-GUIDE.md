# Content guide: how to update the CASS site

There is no admin area and no CMS. Everything a person is likely to change lives in a few plain files under `src/data/`, and the site rebuilds from them. Nothing in them needs code knowledge, and the build checks the rules for you.

| To change | Edit | Notes |
|---|---|---|
| Opening times, service names, schools covered, venues, addresses, phone numbers, managers | `facts/business.yaml` under `cass.directory` (owned by the technical lead) | One register for the whole site. Each value has a status and a source. Change the status to `verified` only when CASS has confirmed it |
| School collection wording, the journey steps, the Life at CASS intro, the Grow family wording, the snack and registration answers | `src/data/local-facts.json` | Each entry is `{ value, status, source }`. Start as `unverified`. Set `verified` only once CASS has confirmed it. `null` with `missing` means "to be supplied" and shows a marked gap |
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
