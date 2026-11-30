# Enquiry forms: simulated now, ready to go live later

Every enquiry form (contact, and the careers "register your interest" form) runs in **simulated mode**: it validates, shows what would happen ("would go to HR / Office administration") and sends nothing. No request leaves the browser.

## Routing (src/data/enquiry.mjs)
| Route | Goes to | Inbox |
|---|---|---|
| General | Office administration | hello@growchildcare.co.uk |
| Recruitment, Training | HR | hr@growchildcare.co.uk |
| Professional | Office administration (proposed) | hello@growchildcare.co.uk |
| CASS, Wedding Crèche Scotland | never sent here; the visitor is pointed to those businesses | n/a |

Inboxes can be overridden with `GROW_INBOX_OFFICE` and `GROW_INBOX_HR`. Both are marked Unverified until confirmed.

## Switching on later (nothing here costs anything until an SMTP provider is chosen)
`lib/enquiry-delivery.mjs` is ready, tested and switched off. It sends only when **all** are true: `ENQUIRY_MODE=live`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` are supplied by the deployment (never committed), and a server-side transport is provided. No mail library is installed and nothing in the browser reaches this code. Still to do at that point: a server endpoint (a paid or hosted decision, so ask Rhys first), consent wording in the privacy page, and a spam-protection review. Header injection is blocked (line breaks removed from name and email).
