# Enquiry forms: simulated now, live emails through Resend built and switched OFF

Out of the box every form (contact, and the careers "Register your interest") is a **simulation**: it checks the message, says which team it would go to, and sends and stores nothing. Live emails are built and tested and switched **off**. They go through Resend using one Vercel function, `api/enquiry.mjs` (the same pattern as the CASS site). It checks the message and emails the route's mailbox (Reply-To is the sender, so the team can just reply). It stores nothing, logs no names, emails or messages, and collects nothing sensitive (no CVs, files or medical details). The simulation stays the fallback.

**Nothing real is written in this repository**: no key, no sender, no mailbox, no person's name. The mailbox for each route is a private Vercel setting.

## Routes (data, editable settings only)
| Route | What it is | Mailbox |
|---|---|---|
| `general` | General enquiries | A setting. To be confirmed by the client: do not assume |
| `recruitment` | Working with us, and the careers interest form | A setting (the HR mailbox, as the client's email said) |
| `training` | Training and development | A setting (the HR mailbox, as the client's email said) |
| `professional` | Schools, professionals and partners | A setting. Proposed only; to be confirmed |
| `cass`, `wedding` | **Links out** to those businesses' own websites | Never emailed from Grow. The form shows the link and posts nothing; the function refuses them |

Every route is optional. A route with no mailbox set takes no messages: the form says it is not ready and nothing is sent. Nothing is ever redirected to another route by guesswork. An unknown route name is treated as `general`, and only if `general` is set.

## Settings (Vercel project, Settings, Environment Variables, Preview first)
| Setting | Value |
|---|---|
| `RESEND_API_KEY` | The Resend API key (a secret: only ever typed into Vercel) |
| `GROW_ENQUIRY_FROM` | `Grow Childcare <name@your-verified-domain>`: a sender on a domain verified in Resend |
| `GROW_ENQUIRY_ROUTES_JSON` | One line: `{"general":"<address>","recruitment":"<address>","training":"<address>","professional":"<address>"}`. Leave out any route that has no mailbox yet. Keys other than those four are refused |
| `GROW_ENQUIRY_LIVE` | `1`. Read twice: at **build** (it changes the form from "Send enquiry (simulation)" to "Send enquiry", and tells the page which routes have a mailbox: names only, never addresses) and by the function. Set it last |
| `GROW_ENQUIRY_ACK` | Optional, **off** by default. `1` also sends the sender one short "we have it" email (never containing the name or message). Anyone can post any address to the function, so an automatic email could be misused to send text to strangers from your domain. Leave it off unless the team wants it |
| `GROW_ENQUIRY_ORIGINS` | Optional: extra site addresses allowed to post, comma separated. The site's own address always works |

Then redeploy. A wrong or missing setting makes the function answer "not live" and send nothing; the form tells the visitor the message was not sent.

## Before it can send to real people (not something the builder can do)
1. **Verify the sending domain in Resend** (SPF, DKIM and, we recommend, DMARC). Whoever controls that domain's DNS adds the records. The builder has not changed and will not change any DNS.
2. **Decide the sender address** and **confirm each route's mailbox** with the client (general and professional are not decided).
3. **Approve the live wording.** The note above the form and the thank-you message are drafts. Check the privacy notice says the same: names and emails are emailed to the team and are not stored on the site.
4. Built-in protection: a hidden field, a size limit, a same-site check and five messages per address per ten minutes (best effort). For more, add a bot check later.
5. Vercel must pick up `apps/grow/api/` in this Astro project. This is confirmed on the first test deploy (no adapter is added).
6. Send a test to yourself first: put your own address in every route in `GROW_ENQUIRY_ROUTES_JSON`.

## What the tests cover (fake Resend, nothing is sent)
Off unless every setting is present; own-key route lookup; optional routes; links out refused; no automatic reply unless asked and never containing the name or message; sensitive fields refused; bots see success and nothing is sent; same-site, size and rate limits; Resend failures reported as not sent; no header injection; nothing logged or stored; no address, key or sender in the repository; a live build shows the live form and the default build stays a simulation; the form states in a browser against a mocked handler.
