# Website Build Source – [Business name to confirm]

## Instructions for the AI
When building or editing this website, always apply every rule in this file. Prioritise technical foundations first, then on-page structure, schema, local signals, and answer-first content. Never skip these for design or visual work.

Business name, business type, locations, services, customers, planned pages, Google Business Profile status, reviews and design notes haven't been supplied. Treat each as **unverified**, never infer them from another client, and don't publish placeholders. Use the approved client workbook and actual website as the source of truth. Ask for missing facts before making claims or releasing pages. None of these measures guarantees Google rankings or citations in AI tools.

## 1. Technical foundations
- Use HTTPS on every public page and redirect HTTP to HTTPS.
- Use clean, short, readable URLs based on the client's confirmed services and page structure. Don't invent service areas or create duplicate location pages.
- Generate and include an XML sitemap containing only real, canonical, indexable public pages and reference it in `robots.txt`.
- Configure `robots.txt` to allow Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot and PerplexityBot to crawl public content. Verify the exact crawler names and current documentation before launch. Don't accidentally block required CSS, JavaScript or images. Search crawling and AI citation aren't guaranteed by allowing these bots.
- Ensure important public pages have no `noindex` directives or conflicting canonical tags. Keep staging and private environments out of the search index.
- Render the main page content in the initial HTML so it remains available without client-side JavaScript. Avoid making important service information dependent on animations or interaction.
- Target mobile Core Web Vitals: Largest Contentful Paint (LCP) under 2.5 seconds, Interaction to Next Paint (INP) under 200 milliseconds, and Cumulative Layout Shift (CLS) under 0.1. Measure real pages and report actual test results rather than claiming the targets are met.

## 2. On-page rules for every key page
- Give each **approved key page** a unique title tag starting with its confirmed main topic and relevant location, where a location genuinely matters. Don't insert an unverified town or region.
- Write a unique meta description describing the real offer and next action. Don't promise rankings or results.
- Use exactly one clear H1 reflecting the page's purpose.
- Use logical H2 and H3 headings, including actual questions the client's target customers ask. Confirm those questions through discovery or genuine customer enquiries rather than presenting invented research as fact.
- Answer each question directly in the first one or two sentences beneath its heading, then add useful context.
- Write short, self-contained paragraphs that make sense when quoted out of context. Avoid unsupported superlatives such as “best in [location]”.
- Write accurate, descriptive alt text for meaningful images and empty alt text for purely decorative images. Don't invent what a client photograph depicts.
- Link relevant pages with clear, descriptive anchor text. Only link to pages that exist and are within the approved scope.

## 3. Schema markup
- Add valid JSON-LD `Organization` or the most accurate `LocalBusiness` subtype on the homepage, based on the client's verified business type. Include the confirmed name, address, telephone, opening hours and logo **only when each item exists and is approved for publication**. Omit unavailable properties rather than fabricating values.
- Add `Service` or `Product` schema on relevant approved pages, reflecting services or products actually offered. Don't invent prices, availability, ratings or reviews.
- Add `BreadcrumbList` structured data where the page has real visible breadcrumb navigation.
- Add `Person` schema on the About page only when a named person is genuinely relevant and their public details are approved.
- Make every structured data claim agree with the visible page and validate the generated markup. Structured data doesn't guarantee a rich result or AI citation.

## 4. Local and trust signals
- Use the client's verified business name, address and telephone consistently across the site and other listings. If the client operates as a service-area business without a published address, don't expose a private address just to complete a template.
- Publish confirmed contact routes, opening hours and location or service-area information wherever useful. Don't fabricate missing details.
- Make the About page specific to the real business, its people and its history. Use genuine approved photographs and documented facts. If materials are missing, flag them as content dependencies rather than making them up.
- **Google Business Profile status: not supplied.** Check whether one exists, who owns it and whether the business is eligible before advising on creation or updates. The client must control the listing.
- **Reviews: no source or permission information supplied.** Display only genuine attributable reviews where permitted; don't write fictional testimonials or invent aggregate star ratings. Ask for a review collection and response plan that follows platform policies and relevant UK rules.

## 5. Content rules for AI answers
- Open each key page with a direct, factual answer to the question the page addresses, grounded in the client's confirmed offer.
- Include FAQ-style sections with complete answers to genuine customer questions about the client's service, product or booking or enquiry process. Don't add FAQs merely to increase word count.
- Prefer first-hand facts, such as documented processes, real project details, service limitations and approved photographs, over generic marketing claims.
- Keep business facts consistent across headings, body text, structured data, metadata, contact details and external listings.
- Give source-supported answers that can stand alone when cited by ChatGPT, Gemini, Perplexity or Google AI Overviews. Never claim a site will be recommended or cited by those tools.
- Update or remove outdated information after client review. Keep important content accessible in ordinary HTML rather than hidden solely in images, videos or interactive widgets.

## 6. Client-specific notes
- **Business name:** Not supplied. Confirm the precise trading name before writing copy, metadata or schema.
- **What they do:** Not supplied. Confirm the core offer and the website's primary customer action.
- **Location(s):** Not supplied. Confirm real premises, published address and genuine operating or service areas. Don't generate speculative local landing pages.
- **Main services:** Not supplied. Collect the approved service list, accurate descriptions and any relevant exclusions before planning service pages.
- **Target customers:** Not supplied. Confirm customer types and the questions they ask before drafting answer-first content.
- **Key pages planned:** Not supplied. Use only pages approved in the statement of requirements; proposed homepage, service, About and contact content mustn't be treated as agreed scope.
- **Existing Google Business Profile and reviews:** Not supplied. Verify listing ownership, status, review sources and publication permissions.
- **Visual and design concept:** Not supplied. Apply the client's approved creative direction when available, preserving authentic imagery, readable typography, accessibility and fast mobile interactions. Don't copy another client's design language.
- **Build and release:** Inspect the existing repository, client workbook and approved requirements first. Implement focused changes in staging, test crawl access, generated HTML, sitemap, canonical URLs, schema, mobile performance and key user journeys. Record the evidence and unresolved issues. Don't launch, change scope or publish unapproved business claims without authorisation.
