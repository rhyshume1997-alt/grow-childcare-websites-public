// Dual offer (Rhys, 13 Dec): wedding nannies and the on-site crèche, three proposed tiers and five proposed promises (docs/DUAL-OFFER.md).
// What must hold: every new piece is visibly marked Proposed, no price figure is on any page (the repository is public), each service page
// lands on its own service and its button pre-selects that service in the enquiry form, and the home page offers the two paths.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SERVICES = [
  ['/mix/wedding-nannies', 'wedding-nanny', 'Dedicated wedding nannies in Scotland'],
  ['/mix/wedding-creche', 'wedding-creche', 'On-site wedding crèche and children’s suite'],
  ['/mix/evening-babysitting', 'evening-babysitting', 'Evening wedding babysitting at your venue or hotel'],
];

test('home: choose your care offers the two paths and the evening link, then the five promises, all marked Proposed', async ({ page }) => {
  await page.goto('/');
  const choose = page.locator('#choose-your-care');
  await expect(choose.locator('a[data-care-path]')).toHaveCount(2);
  await expect(choose.locator('a[data-care-path="wedding-nanny"]')).toHaveAttribute('href', '/mix/wedding-nannies');
  await expect(choose.locator('a[data-care-path="wedding-creche"]')).toHaveAttribute('href', '/mix/wedding-creche');
  await expect(choose.getByRole('link', { name: 'Evening babysitting' })).toHaveAttribute('href', '/mix/evening-babysitting');
  await expect(choose.locator('[data-proposed]')).toHaveCount(1);
  await expect(page.locator('[data-guarantees] [data-guarantee]')).toHaveCount(5);
  await expect(page.locator('[data-guarantees] [data-proposed]')).toHaveCount(1);
  await expect(page.locator('.s-hero [data-proposed]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Choose your care' }).click();
  await expect(page).toHaveURL(/#choose-your-care$/);
});

for (const [path, key, h1] of SERVICES) {
  test(`${path}: its own heading, marked Proposed, and its buttons pre-select "${key}" in the enquiry form`, async ({ page }, info) => {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText(h1);
    await expect(page.locator('.s-page-head [data-proposed]')).toHaveCount(1);
    await expect(page.locator('[data-tiers] [data-tier]')).toHaveCount(1);
    await expect(page.locator('[data-guarantees] [data-guarantee]')).toHaveCount(5);
    const cta = page.locator(`[data-service-cta="${key}"]`);
    await expect(cta).toHaveAttribute('href', `/mix/enquire?service=${key}`);
    if (info.project.name !== 'desktop') return;
    const events = [];
    await page.exposeFunction('wcsEvent', (e) => events.push(e));
    await page.addInitScript(() => window.addEventListener('grow:analytics', (e) => window.wcsEvent(e.detail)));
    await cta.click();
    const form = page.locator('form[data-simulated-enquiry]');
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await expect(form.locator(`input[name="care"][value="${key}"]`)).toBeChecked();
    await expect.poll(() => events.some((e) => e.event === 'service_selected' && e.props.service === key && e.props.from === 'link')).toBe(true);
  });
}

test('the enquiry form: a made-up ?service= value ticks nothing, and the choice can be changed', async ({ page }) => {
  await page.goto('/mix/enquire?service=not-a-service');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await expect(form.locator('input[name="care"]:checked')).toHaveCount(0);
  await form.getByLabel('A mix of these, or not sure yet').check();
  await expect(form.locator('input[name="care"][value="wedding-both"]')).toBeChecked();
});

test('our childcare: the three tiers side by side, the same height, and the "Choosing the right care" questions in the page data', async ({ page }, info) => {
  await page.goto('/mix/our-childcare');
  const tiers = page.locator('#tiers [data-tier]');
  await expect(tiers).toHaveCount(3);
  await expect(page.locator('#tiers [data-proposed]')).toHaveCount(1);
  await expect(page.locator('#choosing .s-faq')).toHaveCount(6);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"FAQPage"') && t.includes('wedding nanny and the on-site crèche'))).toBe(true);
  if (info.project.name === 'desktop') {
    const boxes = await tiers.evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; }));
    expect(new Set(boxes.map((b) => b[0])).size).toBe(1);
    expect(new Set(boxes.map((b) => b[1])).size).toBe(1);
  }
});

test('no price figure on any built page: the repository is public, and prices come only from the private setting', () => {
  const pages = fs.readdirSync(DIST, { recursive: true }).filter((f) => String(f).endsWith('.html'));
  for (const f of pages) expect(fs.readFileSync(`${DIST}${f}`, 'utf8'), String(f)).not.toMatch(/£\s?\d/);
});
