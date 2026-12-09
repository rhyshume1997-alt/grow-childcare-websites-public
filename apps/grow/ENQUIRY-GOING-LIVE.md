# Enquiry forms: simulated now, live emails through Resend built and switched OFF

Out of the box every form (contact, and the careers "Register your interest") is a **simulation**: it checks the message, says which team it would go to, and sends and stores nothing. Live emails are built and tested and switched **off**. They go through Resend using one Vercel function, `api/enquiry.mjs` (the same pattern as the CASS site). It checks the message and emails the route's mailbox (Reply-To is the sender, so the team can just reply). It stores nothing, logs no names, emails or messages, and collects nothing sensitive (no CVs, files or medical details). The simulation stays the fallback.

**Nothing real is written in this repository**: no key, no sender, no mailbox, no person's name. The mailbox for each route is a private Vercel setting.

## Routes (data, editable settings only)
| Route | What it is | Mailbox |
|---|---|---|
| `general` | General enquiries | A setting: the general office mailbox (decided with the owner's team; Lesley still to confirm) |
| `recruitment` | Working with us, and the careers interest form | A setting: the HR mailbox |
| `training` | Training and development | A setting: the same HR mailbox as recruitment (decided) |
| `professional` | Schools, professionals and partners | **Left out for now** (decided): the route takes no messages until it is added |
| `cass`, `wedding` | **Links out** to those businesses' own websites | Never emailed from Grow. The form shows the link and posts nothing; the function refuses them |

Every route is optional. A route with no mailbox set takes no messages: the form says it is not ready and nothing is sent. Nothing is ever redirected to another route by guesswork. An unknown route name is treated as `general`, and only if `general` is set.

## Settings (Vercel project, Settings, Environment Variables, Preview first)
| Setting | Value |
|---|---|
| `RESEND_API_KEY` | The Resend API key (a secret: only ever typed into Vercel) |
| `GROW_ENQUIRY_FROM` | `Grow Childcare <name@your-verified-domain>`: a sender on a domain verified in Resend |
| `GROW_ENQUIRY_ROUTES_JSON` | One line: `{"general":"<general mailbox>","recruitment":"<HR mailbox>","training":"<HR mailbox>"}`. `professional` is left out for now. Leave out any route that has no mailbox yet. Keys other than those four are refused |
| `GROW_ENQUIRY_LIVE` | `1`. Read twice: at **build** (it changes the form from "Send enquiry (simulation)" to "Send enquiry", and tells the page which routes have a mailbox: names only, never addresses) and by the function. Set it last |
| `GROW_ENQUIRY_ACK` | Optional, **off** by default. `1` also sends the sender one short "we have it" email (never containing the name or message). Anyone can post any address to the function, so an automatic email could be misused to send text to strangers from your domain. Leave it off unless the team wants it |
| `GROW_TURNSTILE_SITE_KEY` | **Required once the form is live** (set it with the secret). The Cloudflare Turnstile **site key** (public). Read at **build**: the Managed widget appears in the enquiry forms only in a live build that has it, and only Cloudflare's own script is loaded (`https://challenges.cloudflare.com/turnstile/v0/api.js`, explicit render, no npm package) |
| `GROW_TURNSTILE_SECRET_KEY` | **Required once the form is live.** The Turnstile **secret key** (a secret). Read at **runtime** by the function only, never at build. When set, every post needs a valid token (`cf-turnstile-response`), checked with Cloudflare **before** any email is sent. It fails closed: a missing or invalid token, or Cloudflare not answering, is a 403 and nothing is sent. **Both keys are needed:** a live form with either one missing refuses to send anything (503, `captcha_not_set`; the form says it is not ready and nothing was sent), so it never takes unchecked messages. With the form not live (no go-live settings) it stays a simulation and needs no keys |
| `GROW_ENQUIRY_ORIGINS` | Optional: extra site addresses allowed to post, comma separated. The site's own address always works |

Then redeploy. A wrong or missing setting makes the function answer "not live" and send nothing; the form tells the visitor the message was not sent.

## Cloudflare Turnstile (spam check)
- The form shows the widget, sends its token as `cf-turnstile-response`, and resets the widget after every attempt (a token works once and expires after five minutes). If the check has not been completed, is refused, or Cloudflare's script is blocked, the form says so in plain words and nothing is sent. The widget is keyboard usable (it is Cloudflare's own).
- The function checks the token with Cloudflare's siteverify (form-encoded secret and response, no visitor address, a short timeout) after the cheap checks and the rate limit, before any email. The honeypot stays. No token, address or Cloudflare answer is stored or logged.
- A simulated page never loads Cloudflare's script.
- There is no Content Security Policy in this project today. If one is added, allow `challenges.cloudflare.com` in `script-src` and `frame-src` only.
- Tests use Cloudflare's published **test** keys and a mocked fetch only (site key `1x00000000000000000000AA`, secrets `1x…AA` passes and `2x…AA` fails). Those are for local tests: never set them in Vercel.

## Every Vercel setting name the Grow function needs
`RESEND_API_KEY`, `GROW_ENQUIRY_FROM`, `GROW_ENQUIRY_ROUTES_JSON`, `GROW_ENQUIRY_LIVE`; also required once live: `GROW_TURNSTILE_SITE_KEY`, `GROW_TURNSTILE_SECRET_KEY`; optional: `GROW_ENQUIRY_ACK`, `GROW_ENQUIRY_ORIGINS`. The routes value is one line of JSON with the route names `general`, `recruitment`, `training` and `professional` (each optional); the addresses are typed into Vercel only, never into the repository.

## Before it can send to real people (not something the builder can do)
1. **Verify the sending domain in Resend** (SPF, DKIM and, we recommend, DMARC). Whoever controls that domain's DNS adds the records. The builder has not changed and will not change any DNS.
2. **Decide the sender address** and **confirm each route's mailbox** with the client (general and professional are not decided).
3. **Approve the live wording.** The note above the form and the thank-you message are drafts. Check the privacy notice says the same: names and emails are emailed to the team and are not stored on the site.
4. Built-in protection: a hidden field, a size limit, a same-site check and five messages per address per ten minutes (best effort). For more, add a bot check later.
5. Vercel must pick up `apps/grow/api/` in this Astro project. This is confirmed on the first test deploy (no adapter is added).
6. Send a test to yourself first: put your own address in every route in `GROW_ENQUIRY_ROUTES_JSON`.

## What the tests cover (fake Resend, nothing is sent)
Off unless every setting is present; Turnstile passes, fails, missing token, no secret and Cloudflare down (mocked); the widget and its messages in a browser (Cloudflare's script stubbed); own-key route lookup; optional routes; links out refused; no automatic reply unless asked and never containing the name or message; sensitive fields refused; bots see success and nothing is sent; same-site, size and rate limits; Resend failures reported as not sent; no header injection; nothing logged or stored; no address, key or sender in the repository; a live build shows the live form and the default build stays a simulation; the form states in a browser against a mocked handler.
