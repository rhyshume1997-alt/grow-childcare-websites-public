import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

function pagesFor(site) {
  // Every indexable page from the built sitemap, plus 404 and the simulated-enquiry fallback page.
  const dist = path.resolve(`apps/${site}/dist`);
  const locs = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  return [...new Set([...locs, '/enquiry-simulated', '/this-page-does-not-exist'])];
}

test.describe('all pages', () => {
  test('axe: no serious or critical violations, one h1, no horizontal overflow', async ({ page }, info) => {
    const { site } = info.project.metadata;
    for (const p of pagesFor(site)) {
      await page.goto(p);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${p}: ${v.id} (${v.impact}) ${v.nodes.length} nodes`), `axe on ${p}`).toEqual([]);
      expect(await page.locator('h1').count(), `one h1 on ${p}`).toBe(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow on ${p}`).toBeLessThanOrEqual(0);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
    }
  });

  test('keyboard: skip link is first and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const first = page.locator(':focus');
    await expect(first).toHaveAttribute('href', '#main');
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('reduced motion: no running animations or transitions', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    expect(running).toBe(0);
    await ctx.close();
  });

  test('submitting before hydration falls back to the simulated page and sends nothing', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.locator('form[data-simulated-enquiry] button[type="submit"]').click();
    await expect(page).toHaveURL(/\/enquiry-simulated$/);
    await expect(page.locator('h1')).toHaveText('Nothing has been sent');
    await ctx.close();
  });

  test('JavaScript off: content, navigation and contact fallback still present', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('nav a').first()).toBeVisible();
    await expect(page.locator('[data-contact-fallback]')).toBeVisible();
    await ctx.close();
  });

  test('preview pages are noindex', async ({ page }) => {
    const res = await page.goto('/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    expect(res.headers()['x-robots-tag']).toContain('noindex');
  });
});

test.describe('simulated enquiry', () => {
  // A site may put the form behind a disclosure (Wedding: an invitation envelope).
  // If an opener exists, it must be a real button that reports its state.
  async function openEnquiry(page) {
    const opener = page.locator('[data-enquiry-opener]');
    if (await opener.count()) {
      await opener.first().click();
      await expect(opener.first()).toHaveAttribute('aria-expanded', 'true');
    }
  }

  test('routes, shows the simulation notice, makes no network request and fires one analytics event', async ({ page }, info) => {
    const { site } = info.project.metadata;
    const external = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.push(r.url()); });
    const posts = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
    await page.goto('/');
    await page.evaluate(() => { window.__events = []; window.addEventListener('grow:analytics', (e) => window.__events.push(e.detail)); });
    await openEnquiry(page);
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true'); // client:visible island must hydrate before JS behaviour is tested
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email/i).fill('test@example.com');
    if (site === 'cass') await form.getByLabel(/which service/i).selectOption('riverside');
    await form.getByRole('button', { name: /send/i }).click();
    const result = page.locator('[data-enquiry-result]');
    await expect(result).toContainText(/Simulation only\. Nothing has been sent/);
    await expect(result).toContainText(/not a booking confirmation/);
    if (site === 'cass') await expect(result).toContainText(/Riverside service manager/);
    expect(posts, 'no form POST or other non-GET request').toEqual([]);
    expect(external, 'no request leaves the local server').toEqual([]);
    const events = await page.evaluate(() => window.__events);
    const names = events.map((e) => e.event);
    expect(names.filter((n) => n === 'enquiry_started')).toHaveLength(1);
    if (site === 'cass') expect(names).toContain('service_selected');
    expect(names.at(-1)).toBe('enquiry_submitted');
    expect(names.filter((n) => n === 'enquiry_submitted')).toHaveLength(1);
    expect(events.at(-1).props.simulated).toBe('true');
    const allProps = JSON.stringify(events.map((e) => e.props));
    expect(allProps).not.toContain('test@example.com');
    expect(allProps).not.toContain('Test Person');
  });

  test('validation errors are announced and linked to fields', async ({ page }) => {
    await page.goto('/');
    await openEnquiry(page);
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByRole('button', { name: /send/i }).click();
    const err = form.locator('[data-error-for="email"]');
    await expect(form.locator('[data-enquiry-result]')).toBeEmpty(); // no success message, so no enquiry_submitted
    await expect(err).toBeVisible();
    const id = await err.getAttribute('id');
    await expect(form.getByLabel(/email/i)).toHaveAttribute('aria-describedby', new RegExp(id));
  });
});
