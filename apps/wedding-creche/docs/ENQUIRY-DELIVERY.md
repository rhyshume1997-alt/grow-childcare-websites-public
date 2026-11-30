# Enquiry routing and delivery: ready to switch on, not switched on

Every enquiry form on all three versions is **simulated**. Nothing is sent, stored or passed on. This page says how enquiries are routed, and what's needed to start sending real emails.

## Routing (Lesley, 30 Nov 2026)
| Who's enquiring | Route | Goes to |
|---|---|---|
| A couple, a guest, family helping out, a planner, or a venue with a date | `wedding-director` | **Lesley**, directly (wedding and event bookings) |
| A venue without a date, or "Other" | `wedding-general` | **the Grow Childcare office**, hello@growchildcare.co.uk |

- The rule is `routeFor()` in `src/data/recipients.ts`, and the visitor-facing labels are `ROUTE_LABELS` in the same file.
- After a simulated send, the visitor is told who it *would* go to and that nothing was sent.
- Lesley's own address is never written in this repository. It's a private setting, below.

## Switching on real delivery (later, with approval)
The site is static, so real sending needs three things:
- a small server function (to be added and reviewed when approved);
- one of the two email routes below;
- the owner's go-ahead.

That function should use `deliveryStatus()` and `composeEnquiryEmail()` from `src/lib/delivery.ts`. They decide the route, the inbox and the email's wording, and they're already tested.

| Setting | For |
|---|---|
| `WCS_ENQUIRY_DELIVERY` | `smtp` or `microsoft-graph` (default `simulated`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `WCS_FROM_ADDRESS` | sending through an SMTP mailbox |
| `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_SENDER_MAILBOX` | sending through Microsoft 365 (Graph) |
| `WCS_BOOKINGS_INBOX` | Lesley's address, for booking enquiries |
| `WCS_GENERAL_INBOX` | optional; defaults to hello@growchildcare.co.uk |
| `WCS_ENQUIRY_LIVE` | must be exactly `yes`, as a deliberate final switch |

- **When it goes live:** `deliveryStatus()` reports live only when the mode, every setting, every inbox and `WCS_ENQUIRY_LIVE=yes` are all present. Otherwise it lists exactly what's missing.
- **Where the settings go:** the hosting settings, never in this repository.
- **What the email contains:** only the form's answers, never the hidden anti-spam field or anything unexpected. It ends "This is an enquiry, not a booking."

## Payment
There is no online payment anywhere. Once a plan is agreed, Lesley sends an invoice through Xero. There's no Xero integration: the site only says so.
