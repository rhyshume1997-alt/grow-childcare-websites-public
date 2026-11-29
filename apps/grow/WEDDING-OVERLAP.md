# Grow and Wedding Crèche Scotland: overlap map (analysis only)

**Nothing here goes live. No redirect, removal or content change is made or proposed for go-live without approval.** This continues the lead's `docs/discovery/grow/wedding-overlap.md` and decision D-024. It's the document the brief asks for; the dedicated `grow/wedding-overlap-map` branch can extend it once Search Console data exists.

## What exists

| URL | Content | Wedding related? | Clicks, impressions, queries | Inbound links |
|---|---|---|---|---|
| `https://growchildcare.co.uk/` | Single page. Title, H1 and description are all "bespoke childcare services for weddings and events". Sections: About, What we do, Price list, Contact | **Yes, all of it** | **Unavailable.** No Search Console access yet | Unknown |

Source: `facts/url-baselines/grow/url-inventory.csv` and the 28 Nov 2026 capture. The SEO research verified (one day, google.co.uk) that Grow ranks first for "grow childcare scotland". It did not record rankings for wedding terms. We don't know what, if anything, the page ranks for.

## Decision recorded in the architecture

- **X4 and D-024:** Grow keeps its single URL. The home page content changes to the parent brand only **once Wedding Crèche Scotland is live**. No redirect of `/`, because it is the whole domain.
- There are no other Grow URLs to redirect, so **there is no redirect map**. `www` and `http` behaviour is unverified (connection reset and no resolution through the proxy).

## What the prototype does about it

| Content on the current Grow page | In this prototype | Destination once Wedding Crèche is live |
|---|---|---|
| Wedding and event childcare, as the H1 | Replaced by "Growing with families." Wedding gets one equal route and one sentence | Detailed copy lives on Wedding Crèche Scotland only |
| Babysitting, play spaces, parent helpers, parties, pet sitting | Not shown | Wedding builder or client decision |
| Price list (£300, from £30 an hour, teepees, party bags, pet care) | Not shown | Client decision C-11 |
| "Fully insured", staff checks, SSSC | Not shown (held back) | Only with evidence |
| Contact form with file attachments and reCAPTCHA | Not carried over. New form takes no files, no children's data, and is simulated | Live handler is later, approved work |

No wedding wording on Grow duplicates Wedding Crèche Scotland's copy. A test (`tests/grow.spec.mjs`) fails if a price, teepee, party bag or pet care appears on any Grow page.

## Risk and options (from the lead's analysis)

The single indexed page changes subject. Wedding rankings on Grow may drop while the new domain builds up. Options A (parent page, short wedding route), B (A plus a `/weddings-and-events` summary page) and C (Wedding Crèche launches on Grow's domain first) are in `docs/discovery/grow/wedding-overlap.md`. **Recommendation, unchanged and pending data: A.** I haven't added a B page, because a page that only says "go elsewhere" is a thin-page risk.

## Needed before any go-live decision

1. 16 months of Search Console data for `growchildcare.co.uk`: queries, clicks, impressions, positions for `/`.
2. Confirmation of who owns the domain and the exact Wedding Crèche domain.
3. Wedding Crèche Scotland live and indexable **before** Grow's home content changes.
4. Weekly Search Console checks for 8 weeks after the change.
5. An owner decision on pet sitting, teepee hire and party bags.
