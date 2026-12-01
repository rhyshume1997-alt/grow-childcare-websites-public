# The service menu and prices

**Source:** rebuilt on 1 Dec 2026 from Lesley's 2026 events price list (as relayed), and nothing else. The bronze, silver and gold collections and the unsupported items (extended hours as a separate item, and "something for your event") are removed.

**Presentation:** the same on Plain, Designed and Mix. Designed and Mix keep the wedding stationery menu card.

## What the menu shows
- **To start, the starter package:** a daytime session of two and a half hours, with two of our team and a range of play equipment, toys, games and resources, for up to six children.
  - Its proposed name, "The Little Guest Experience", is shown as a flagged proposal.
  - It's distinguished from the crèche's registered capacity, up to 32 children aged 3 months to 12 years (flagged).
- **Add to suit your event:**
  - additional childcare practitioners (a day rate until 7pm, an evening rate from 7pm);
  - teepee hire (dressed with cushions and bunting or fairy lights, priced per teepee per day or session);
  - party bags (a memento for younger guests, priced per bag);
  - additional toys, games and equipment (including inflatables and ball pools, on request).
- **Included** (flagged until approved): a complimentary consultation meeting of up to two hours, and set up and clear up time at each event.
- **Other price-list facts, shown elsewhere:**
  - staff credentials and the first aider and senior manager at every event ("What we bring" and the home page team section);
  - mileage outside the Glasgow area, and overnight costs (the costs section).
- **Not on the site until confirmed:** bell tents, pet care and any insurance wording.
- **The message throughout:** every arrangement is tailored to the event, and final quotes depend on the event.

## Prices: configurable, unpublished
Every price shows the placeholder "Price to follow". No figure is written in this public repository. When Lesley confirms the figures and that they can be shown, whoever manages the hosting adds two private settings (environment variables):

| Setting | Value |
|---|---|
| `WCS_PRICES_PUBLISHED` | `true` |
| `WCS_PRICE_LIST` | JSON of display strings keyed by item id |

- **Item ids:** `starter`, `practitioners`, `teepee`, `party-bags`, `equipment`.
- **Wording:** the intended display wording was agreed in review. It isn't stored here, because the repository is public.
- **Without both settings:** every price shows the placeholder.
- **A malformed list:** stops the build with a clear message.
- **Tests:** `tests/lesley.spec.mjs` covers this.

## Still to confirm with Lesley
- That the prices can be shown, and the exact figures (the evening rate in particular).
- "The Little Guest Experience" as the starter package's name.
- How larger groups are staffed and priced.
- Approval to publish the staff checks, the first aider and senior manager statement, and the travel wording.
- Whether pet care or bell tents are still offered (they're on the live site, not in the 2026 price list).
