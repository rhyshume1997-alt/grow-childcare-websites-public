# The service menu and prices

Lesley (30 Nov 2026) asked for:
- a service menu in a bronze, silver and gold style, with optional extras;
- the menu presented like wedding stationery in the Designed and Mix versions;
- editable placeholder values and **no real prices**. Her price list is private and this repository is public.

## What's on the site (all three versions)
- **The starter:** The Little Guest Experience, the crèche at the venue.
- **Optional extras:**
  - additional childcare practitioners;
  - extended childcare hours;
  - teepee hire;
  - party bags;
  - toys, games and play equipment;
  - something for your event.
- **Three collections, in a bronze, silver and gold style:**
  - **Bronze**, The Ceremony;
  - **Silver**, The Celebration;
  - **Gold**, The Last Dance.
  - Each is a starting point, always tailored.
- **Every price shows a placeholder:** "Price to follow". The menu also says prices are set out in the plan, invoiced once it's agreed, with no online payment.
- **Presentation:**
  - **Designed:** the menu is the printed menu card, and the collections sit side by side with their tier printed above each name.
  - **Mix:** both are set as printed cards.
  - **Plain:** a straightforward list.

## Editing the menu
Everything is in `apps/wedding-creche/src/data/menu.ts`: names, descriptions, the extras, and the collections with their `tier` labels (`Bronze`, `Silver`, `Gold`). Change the words there and all three versions follow.

## Prices, without putting them in the repository
Real prices are never written in any file here. When Lesley approves showing prices, whoever manages the hosting adds two private settings (environment variables) to the project:

| Setting | Value |
|---|---|
| `WCS_PRICES_PUBLISHED` | `true` |
| `WCS_PRICE_LIST` | JSON of display strings keyed by item id, for example `{"starter":"from …","teepee":"…","ceremony":"…"}` |

- **Item ids:**
  - `starter`;
  - `practitioners`, `hours`, `teepee`, `party-bags`, `play`, `other`;
  - `ceremony`, `celebration`, `last-dance`.
- **What a build shows:**
  - any item missing from the list keeps the placeholder;
  - without both settings, every item shows the placeholder;
  - a malformed list stops the build with a clear message, rather than showing something wrong.
- **Tests:** `tests/lesley.spec.mjs` covers this.
