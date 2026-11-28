# Grow Childcare: discovery, 2026-11-28

Read-only capture of `https://growchildcare.co.uk/`. Nothing was changed on the live site, DNS or email.

| Observation | Evidence |
|---|---|
| Platform: GoDaddy Website Builder 8.0.0000 (generator tag). The same platform as CASS | `evidence/.../home.html` |
| One indexable URL. `sitemap.xml` is an index pointing to `sitemap.website.xml` (the home page only) and `sitemap.ols.xml` (HTTP 401, an online-store sitemap) | `evidence/.../sitemap*.xml` |
| `robots.txt` blocks only `/404` | `evidence/.../robots.txt` |
| Title and H1: "Bespoke childcare services for weddings and events". The whole site is the wedding and events offer | `home.extract.json` |
| The H1 is rendered twice, and the brand H3 four times (GoDaddy responsive duplicates). No JSON-LD | `home.extract.json` |
| Claims on the page: since 2014, fully insured, staff enhanced disclosure checked and SSSC registered. **All held back until evidenced** | `facts/business.yaml` (`grow.credential_claims`) |
| Price list: £300 small staffed play space, from £30 an hour, POA, teepees from £25, party bags from £10, pet care from £25 an hour | `facts/business.yaml` (`wedding_creche.price_list_on_current_grow_site`) |
| Contact: hello@growchildcare.co.uk, 07496 894265, Sheddens Mews, 119a Busby Road, Clarkston. The same Busby Road address appears in the CASS JSON-LD | `facts/business.yaml` |
| Contact form takes file attachments and uses reCAPTCHA. Cookie banner mentions analytics | `home.html` |
| Not verified: `www.growchildcare.co.uk` (connection reset through the proxy) and `http://` (didn't resolve through the proxy). Redirect behaviour unknown | — |
| Domain ownership: **unconfirmed** (owner, 2026-11-28) | — |

`home.extract.json` has the font-licence contact emails embedded in GoDaddy's font CSS removed. They aren't Grow's.
