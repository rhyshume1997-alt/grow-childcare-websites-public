// The designed version lives under /designed, and the existing tests were written for it at the site root. This wraps page.goto so a path
// such as '/our-services' opens '/designed/our-services'. Paths that already name a version, and the shared fallback page /enquiry-simulated,
// are left alone. Tests for the other versions pass full paths (for example '/plain/prices').
import { test as base, expect } from '@playwright/test';

export const VERSIONS = ['plain', 'designed', 'mix'];
export const PAGE_PATHS = ['', '/our-services', '/holiday-club', '/prices', '/contact-us'];

export function inDesigned(url) {
  if (typeof url !== 'string' || !url.startsWith('/')) return url;
  if (url.startsWith('/enquiry-simulated') || VERSIONS.some((v) => url === `/${v}` || url.startsWith(`/${v}/`) || url.startsWith(`/${v}#`) || url.startsWith(`/${v}?`))) return url;
  if (url === '/' || url.startsWith('/#') || url.startsWith('/?')) return '/designed' + url.slice(1);
  return '/designed' + url;
}

function patch(page) {
  if (page.__designed) return page;
  const goto = page.goto.bind(page);
  page.goto = (url, opts) => goto(inDesigned(url), opts);
  page.__designed = true;
  return page;
}

export const test = base.extend({
  page: async ({ page }, use) => { await use(patch(page)); },
  browser: async ({ browser }, use) => {
    if (!browser.__designed) {
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async (o) => {
        const ctx = await newContext(o);
        const newPage = ctx.newPage.bind(ctx);
        ctx.newPage = async () => patch(await newPage());
        return ctx;
      };
      browser.__designed = true;
    }
    await use(browser);
  },
});
export { expect };
