// Tests for the staff lanyard rail (TeamLanyardRail, MIT, DHxWhy). Real pointer, touch and keyboard input.
// The rail is a rail from 1145px up and a carousel below that, so some tests apply to one mode only.
import { test, expect } from './fixtures.mjs';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const results = path.resolve(here, '../../../reports/cass-e2e');
fs.mkdirSync(results, { recursive: true });

const RAIL = '[data-slot="team-lanyard-rail"]';
const READY = `${RAIL}:not([data-mode="pending"])`;
const modeFor = (width) => (width >= 1145 ? 'rail' : 'carousel');
const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];

async function mount(page, { settle = 1500 } = {}) {
  await page.goto('/');
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]').scrollIntoView({ block: 'center' }));
  await page.waitForSelector(READY);
  await page.waitForTimeout(settle); // the springs settle and the animation loop stops
}
const slotX = (page, i) => page.locator(`[data-lanyard="${i}"]`).evaluate((el) => parseFloat(/translate3d\(([-\d.]+)px/.exec(el.style.transform)?.[1] ?? 'NaN'));

test.describe('lanyard: what it is', () => {
  test('mounts as a rail on wide screens and a carousel on narrow ones, with six badges', async ({ page }, info) => {
    await mount(page);
    const { width } = info.project.use.viewport;
    await expect(page.locator(RAIL)).toHaveAttribute('data-mode', modeFor(width));
    await expect(page.locator('[data-badge]')).toHaveCount(6);
    if (modeFor(width) === 'carousel') await expect(page.locator('.lr-dot')).toHaveCount(6);
    else await expect(page.locator('.lr-dot')).toHaveCount(0);
  });

  test('every badge names the person slot, the role and the service, and says it is unconfirmed', async ({ page }) => {
    await mount(page);
    const badges = page.locator('[data-badge]');
    await expect(badges).toHaveCount(6);
    // No aria-label: the name is the text printed on the face that is showing (WCAG 2.5.3, label in name).
    await expect(badges.first()).not.toHaveAttribute('aria-label', /.+/);
    const wanted = ['Riverside', 'Carlibar', 'Netherlee', 'St Clare’s and Calderwood Lodge', 'Eaglesham', 'Giffnock'];
    // The front prints the name and the service (the role is only in the badge's name). The drawn service is hidden from assistive technology, so it is read once. Then the hint.
    for (let i = 0; i < 6; i++) await expect(badges.nth(i)).toHaveAccessibleName(new RegExp(`^Name to be supplied\\s+Service manager,\\s+${wanted[i]}\\s+(Click|Tap) for details$`));
    // The marked Sample in the photo window says it is a placeholder, so there is no separate footnote
    await expect(page.locator('.lr-foot')).toHaveCount(0);
  });

  test('no QR code, no barcode, no ID number, no photograph, no canvas, no demonstration staff', async ({ page }) => {
    await mount(page);
    const text = await page.locator(RAIL).evaluate((el) => el.textContent);
    expect(text).not.toMatch(/\d{6,}/); // the original printed a 9 digit number
    const qrLike = await page.locator(`${RAIL} svg path`).evaluateAll((ps) => ps.filter((p) => (p.getAttribute('d') ?? '').length > 300).length);
    expect(qrLike, 'no long generated path such as a QR code or barcode').toBe(0);
    await expect(page.locator(`${RAIL} canvas, ${RAIL} img`)).toHaveCount(0);
    for (const demo of ['Ada Lindqvist', 'Ravi Menon', 'Imani Okafor', 'Kenji Arata', 'Lucia Ferreira', 'Mateo Ruiz', 'Mila Novak', 'Noah Mensah', 'Acme']) expect(text).not.toContain(demo);
    const html = await page.content();
    expect(html).not.toContain('21st.dev/assets');
  });

  test('the front is simple: the photograph (or a marked Sample), the name, the service it belongs to and the CASS branding, with a visible hint. The role and contact links are not drawn on it', async ({ page }) => {
    await mount(page);
    const front = page.locator('[data-face="front"]').first();
    await expect(front.locator('.lr-org')).toHaveText('Clarkston After School Service');
    await expect(front.locator('.lr-name')).toHaveText('Name to be supplied');
    await expect(front.locator('.lr-service')).toHaveText('Riverside');
    await expect(front.locator('.lr-service')).toHaveAttribute('aria-hidden', 'true');
    await expect(front.locator('.lr-sample')).toHaveText('Sample');
    expect(await front.locator('.lr-role, .lr-link').count(), 'no role or contact link is drawn on the front').toBe(0);
    // the hint is real, visible text: a pointer is told to click, a finger to tap (CSS decides which, so the other is not shown)
    const shown = await front.locator('.lr-hint > span').evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.textContent));
    expect(shown).toEqual(['Click for details']);
    const box = await front.locator('.lr-hint').boundingBox();
    expect(box.height, 'the hint is a visible pill').toBeGreaterThan(20);
  });

  test('turned over, the back reads like a staff pass: role bar, name, service, introduction, contact route and a way back, all marked as a sample', async ({ page }) => {
    await mount(page);
    await page.locator('[data-badge="0"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1200);
    const back = page.locator('[data-face="back"]').first();
    await expect(back.locator('.lr-idstrip')).toHaveText('Service manager');
    await expect(back.locator('.lr-back-name')).toHaveText('Name to be supplied');
    await expect(back.locator('.lr-back-team')).toHaveText('Riverside');
    await expect(back.locator('.lr-bio')).toHaveText('Introduction to be supplied by CASS.');
    await expect(back.locator('.lr-bandtext--l')).toHaveText('Staff');
    await expect(back.locator('.lr-bandtext--r')).toHaveText('Sample');
    await expect(page.locator('[data-links] a')).toHaveCount(3);
    await expect(page.locator('[data-links] [data-turn-back]')).toBeVisible();
    await expect(page.locator('[data-links] [data-turn-back]')).toHaveText('Turn back');
    // nothing on it is a fake credential
    const text = await back.innerText();
    expect(text).not.toMatch(/\b\d{5,}\b|barcode|expires|issued|licen[cs]e|DBS|PVG|registered/i);
    // everything fits inside the card
    const fit = await page.evaluate(() => {
      const faceEl = document.querySelector('[data-face="back"]');
      const face = faceEl.getBoundingClientRect();
      const out = [];
      for (const el of faceEl.querySelectorAll('.lr-idstrip, .lr-back-name, .lr-back-team, .lr-bio, .lr-contact, .lr-link')) {
        const r = el.getBoundingClientRect();
        if (r.bottom > face.bottom + 0.5 || r.right > face.right + 0.5 || r.left < face.left - 0.5) out.push(el.className);
        if (el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('lr-idstrip')) out.push('clipped ' + el.className);
      }
      return out;
    });
    expect(fit, 'nothing on the back runs off the card or is cut off').toEqual([]);
  });

  test('the captions have no em dash and say how to get the details', async ({ page }) => {
    await mount(page);
    const before = await page.locator('.lr-caption').innerText();
    expect(before).toMatch(/Click a badge for details|Tap a badge for details/);
    await page.locator('[data-badge="0"]').focus();
    await page.keyboard.press('Enter');
    const caption = await page.locator('.lr-caption').innerText();
    expect(caption).not.toContain('\u2014');
    expect(caption).toContain('Name to be supplied, Service manager');
    expect(caption).toMatch(/Press Esc or use Turn back to return/);
  });

  test('the contact list is outside the rail and has every route, so nobody has to use the rail', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(`[data-managers]`)).toHaveCount(1);
    expect(await page.locator(`${RAIL} [data-managers]`).count()).toBe(0);
    const rows = page.locator('[data-managers] li');
    await expect(rows).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      await expect(rows.nth(i).locator(`a[href*="service=${SERVICES[i]}"]`)).toHaveCount(1);
      await expect(rows.nth(i).locator('a[href^="mailto:"]')).toHaveCount(1);
      await expect(rows.nth(i).locator('a[href^="tel:"]')).toHaveCount(1);
      await expect(rows.nth(i)).toContainText(/to be supplied/i);
    }
  });
});

test.describe('lanyard: no automatic motion', () => {
  test('nothing flips by itself, and no animation loop runs once it has settled', async ({ page }) => {
    await page.addInitScript(() => { window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf += 1; return o(cb); }; });
    await mount(page, { settle: 2500 });
    await expect(page.locator(RAIL)).toHaveAttribute('data-flipped', '');
    const afterSettle = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(6000); // the original's autoplay would have flipped several badges by now
    await expect(page.locator(RAIL)).toHaveAttribute('data-flipped', '');
    expect(await page.evaluate(() => window.__raf), 'no animation frames are requested while idle').toBe(afterSettle);
    const events = await page.evaluate(() => window.__events ?? []);
    expect(events).toEqual([]);
  });
});

test.describe('lanyard: keyboard', () => {
  test('roving focus, arrows, Home and End, Enter and Space flip, links reachable, Escape returns focus to the badge', async ({ page }) => {
    await mount(page);
    const badges = page.locator('[data-badge]');
    await badges.nth(0).focus();
    await expect(badges.nth(0)).toBeFocused();
    expect(await page.locator('[data-badge][tabindex="0"]').count(), 'exactly one badge is in the tab order').toBe(1);
    await page.keyboard.press('ArrowRight');
    await expect(badges.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(badges.nth(5)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(badges.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowLeft'); // stays at the first
    await expect(badges.nth(0)).toBeFocused();
    const ring = await badges.nth(0).evaluate((el) => { const s = getComputedStyle(el); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);

    await page.keyboard.press('Enter');
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(RAIL)).toHaveAttribute('data-flipped', '0');
    await expect(page.locator('[data-links] a').first()).toBeVisible({ timeout: 4000 });
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-links] a').nth(0)).toBeFocused();
    const linkRing = await page.locator('[data-links] a').nth(0).evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth));
    expect(linkRing).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-links] a').nth(1)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-links] a').nth(2)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-links] [data-turn-back]')).toBeFocused();
    await page.keyboard.press('Enter'); // Turn back by keyboard: focus goes back to the badge
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(badges.nth(0)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(badges.nth(0)).toBeFocused();

    await page.keyboard.press('Space');
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(badges.nth(0)).toHaveAttribute('aria-pressed', 'false');
  });

  test('the badge back has the contact links, each with a readable name and a target of at least 24px', async ({ page }) => {
    await mount(page);
    await page.locator('[data-badge="2"]').focus();
    await page.keyboard.press('Enter');
    const links = page.locator('[data-links] a');
    await expect(links).toHaveCount(3, { timeout: 4000 });
    await expect(links.first()).toBeVisible({ timeout: 4000 });
    await page.waitForTimeout(600);
    expect(await links.allInnerTexts()).toEqual(['Enquire', 'Email', 'Call']);
    await expect(links.nth(0)).toHaveAttribute('href', '/designed/contact-us?service=netherlee#enquire');
    await expect(links.nth(1)).toHaveAttribute('href', /^mailto:netherlee@/);
    await expect(links.nth(2)).toHaveAttribute('href', /^tel:\d+$/);
    for (let i = 0; i < 3; i++) {
      const box = await links.nth(i).boundingBox();
      expect(box.height, `link ${i} is at least 24px tall`).toBeGreaterThanOrEqual(23.5);
    }
  });
});

test.describe('lanyard: text and targets', () => {
  test('all badge text is at least 12px, in both faces, at this width', async ({ page }) => {
    await mount(page);
    await page.locator('[data-badge="1"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    const sizes = await page.locator(RAIL).evaluate((root) => {
      const out = [];
      for (const el of root.querySelectorAll('.lr-name,.lr-service,.lr-hint > span,.lr-foot,.lr-bio,.lr-link,.lr-back-name,.lr-back-team,.lr-idstrip,.lr-bandtext,.lr-sample,.lr-org,.lr-cap1,.lr-cap2')) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 12) out.push(`${el.className} ${fs.toFixed(1)}px`);
      }
      return out;
    });
    expect(sizes).toEqual([]);
  });

  test('carousel dots are 44px tall and labelled, and move the carousel', async ({ page }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'carousel', 'dots exist in carousel mode only');
    await mount(page);
    const dots = page.locator('.lr-dot');
    for (let i = 0; i < 6; i++) { const box = await dots.nth(i).boundingBox(); expect(box.height).toBeGreaterThanOrEqual(43.5); expect(box.width).toBeGreaterThanOrEqual(27); }
    await expect(dots.nth(2)).toHaveAttribute('aria-label', /^Show Name to be supplied, Netherlee$/);
    await dots.nth(2).click();
    await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator(RAIL)).toHaveAttribute('data-active', '2');
  });
});

test.describe('lanyard: mouse', () => {
  test('a badge can be dragged along the rail, and the cord can be pulled, then everything settles back', async ({ page }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'rail', 'dragging a badge is a rail behaviour');
    await mount(page);
    const box = await page.locator('[data-badge="2"]').boundingBox();
    const x0 = await slotX(page, 2);
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(cx + i * 10, cy + 2, { steps: 1 });
    await page.waitForTimeout(150);
    const dragged = await slotX(page, 2);
    expect(dragged - x0, 'the badge followed the pointer').toBeGreaterThan(60);
    await page.mouse.up();
    await page.waitForTimeout(2500);
    expect(Math.abs((await slotX(page, 2)) - x0), 'it returns to its place').toBeLessThan(3);

    // pull the cord down
    const box5 = await page.locator('[data-badge="4"]').boundingBox();
    await page.mouse.move(box5.x + box5.width / 2, box5.y + 40);
    await page.mouse.down();
    await page.mouse.move(box5.x + box5.width / 2, box5.y + 40 + 40, { steps: 6 });
    await page.waitForTimeout(100);
    const stretch = await page.locator('[data-strap]').nth(4).evaluate((el) => parseFloat(el.style.getPropertyValue('--stretch')));
    expect(stretch, 'the cord stretched').toBeGreaterThan(5);
    await page.mouse.up();
    await page.waitForTimeout(1500);
    const rest = await page.locator('[data-strap]').nth(4).evaluate((el) => parseFloat(el.style.getPropertyValue('--stretch')));
    expect(Math.abs(rest)).toBeLessThan(0.5);
  });

  test('clicking a badge flips it. A slip on the back or a click on a contact link never flips it. Turn back does', async ({ page }) => {
    await mount(page);
    // In the carousel only the centred badge is in reach. On the rail any badge is.
    const index = modeFor((await page.viewportSize()).width) === 'rail' ? 3 : Number((await page.locator(RAIL).getAttribute('data-active')) || 0);
    const badge = page.locator(`[data-badge="${index}"]`);
    // contact links navigate away in a real page. Stop that, so the test can see what the click did to the badge.
    await page.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[data-contact], a[data-service-link]')) e.preventDefault(); }, true));
    await badge.click({ delay: 40 });
    await expect(badge).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(1300);
    const box = await badge.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.35, { delay: 40 }); // the name and introduction area of the back
    await page.waitForTimeout(300);
    await expect(badge).toHaveAttribute('aria-pressed', 'true');
    const email = page.locator('[data-links] a[data-contact="email"]');
    await email.click({ delay: 40 });
    await page.locator('[data-links] a[data-contact="phone"]').click({ delay: 40 });
    await page.locator('[data-links] a[data-service-link]').click({ delay: 40 });
    await page.waitForTimeout(300);
    await expect(badge, 'clicking contact links did not flip the badge').toHaveAttribute('aria-pressed', 'true');
    // The badge is still swinging after the earlier clicks. A press that goes down on a moving button can come up off it, which is no click at all,
    // so wait until the button has held still before pressing it (this was the one intermittent failure of this test).
    const turnBack = page.locator('[data-links] [data-turn-back]');
    await expect.poll(async () => { const a = await turnBack.boundingBox(); await page.waitForTimeout(120); const b = await turnBack.boundingBox(); return !!a && !!b && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5; }, { timeout: 8000 }).toBe(true);
    await turnBack.click(); // no hold: down and up in the same instant, so a residual swing cannot carry the pointer off the button
    await expect(badge).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('lanyard: touch', () => {
  async function touchContext(browser, info, extra = {}) {
    const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, hasTouch: true, isMobile: true, ...extra });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    const swipe = async (from, to, ms = 360, steps = 18) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y }] });
      for (let i = 1; i <= steps; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }] });
        await page.waitForTimeout(ms / steps);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    return { ctx, page, swipe };
  }

  test('swiping sideways moves the carousel to the next badge', async ({ browser }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'carousel', 'swipe is the carousel behaviour');
    const { ctx, page, swipe } = await touchContext(browser, info);
    await mount(page);
    const before = await page.locator(RAIL).getAttribute('data-active');
    const box = await page.locator('[data-badge]').nth(Number(before || 0)).boundingBox();
    const y = box.y + box.height / 2;
    await swipe({ x: box.x + box.width * 0.8, y }, { x: box.x + box.width * 0.8 - 160, y });
    await page.waitForTimeout(900);
    const after = await page.locator(RAIL).getAttribute('data-active');
    expect(after, 'the active badge changed').not.toBe(before);
    expect(Number(after)).toBe((Number(before || 0) + 1) % 6);
    await expect(page.locator(`.lr-dot[aria-current="true"]`)).toHaveCount(1);
    await ctx.close();
  });

  test('the page still scrolls when a finger starts on a badge, up and down, so touch scrolling is not trapped', async ({ browser }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'carousel', 'touch scrolling matters on touch sized screens');
    const { ctx, page, swipe } = await touchContext(browser, info);
    await mount(page);
    const box = await page.locator('[data-badge]').nth(0).boundingBox();
    const start = { x: box.x + box.width / 2, y: Math.min(box.y + box.height / 2, info.project.use.viewport.height - 160) };
    const y0 = await page.evaluate(() => window.scrollY);
    await swipe(start, { x: start.x, y: start.y - 260 }); // finger moves up, page moves down
    await page.waitForTimeout(700);
    const y1 = await page.evaluate(() => window.scrollY);
    expect(y1 - y0, 'scrolled down').toBeGreaterThan(100);
    const box2 = await page.locator('[data-badge]').nth(0).boundingBox();
    const start2 = { x: box2.x + box2.width / 2, y: Math.max(120, Math.min(box2.y + box2.height / 2, info.project.use.viewport.height - 200)) };
    await swipe(start2, { x: start2.x, y: start2.y + 220 }); // finger moves down, page moves up
    await page.waitForTimeout(700);
    const y2 = await page.evaluate(() => window.scrollY);
    expect(y1 - y2, 'scrolled back up').toBeGreaterThan(80);
    await ctx.close();
  });

  test('tapping the badge in the middle turns it over at once. Tapping the back or a link does not turn it back. Turn back does', async ({ browser }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'carousel', 'touch behaviour');
    const { ctx, page } = await touchContext(browser, info);
    await mount(page);
    const badge = page.locator('[data-badge]').nth(0);
    const box = await badge.boundingBox();
    // the front says "Tap for details" on a touch screen
    const shown = await page.locator('[data-face="front"]').first().locator('.lr-hint > span').evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.textContent));
    expect(shown).toEqual(['Tap for details']);
    await page.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a[data-contact], a[data-service-link]')) e.preventDefault(); }, true));
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(badge).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(1100);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.3);
    await page.waitForTimeout(300);
    await expect(badge, 'a tap on the back does not turn it back').toHaveAttribute('aria-pressed', 'true');
    const em = await page.locator('[data-links] a[data-contact="email"]').boundingBox();
    await page.touchscreen.tap(em.x + em.width / 2, em.y + em.height / 2);
    await page.waitForTimeout(300);
    await expect(badge, 'a tap on a contact link does not flip it').toHaveAttribute('aria-pressed', 'true');
    const tb = await page.locator('[data-links] [data-turn-back]').boundingBox();
    await page.touchscreen.tap(tb.x + tb.width / 2, tb.y + tb.height / 2);
    await expect(badge).toHaveAttribute('aria-pressed', 'false');
    await ctx.close();
  });

  test('on a phone the middle badge faces front and is prominent, with its neighbours partly visible', async ({ browser }, info) => {
    test.skip(info.project.use.viewport.width >= 500, 'phone widths only: a tablet shows several whole badges, which is fine');
    const { ctx, page } = await touchContext(browser, info);
    await mount(page);
    const vw = info.project.use.viewport.width;
    // The middle badge faces front before anyone has touched it.
    // (the tilt is CSS in the carousel, so read the computed matrix: rotateY(a) puts sin(a) in m13)
    const tilt = (i) => page.locator('[data-flip]').nth(i).evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m13));
    expect(await tilt(0), 'the middle badge faces straight at the viewer').toBeLessThan(0.01);
    expect(await tilt(1), 'a neighbour hangs at its own slight angle').toBeGreaterThan(0.05);
    const measure = () => page.evaluate(() => [...document.querySelectorAll('[data-badge]')].map((b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width }; }));
    const visible = (b) => Math.max(0, Math.min(b.r, vw) - Math.max(b.l, 0)) / b.w;
    const checkCentred = (view, i) => {
      const centre = view[i];
      expect(centre.l, 'the middle badge is fully on screen').toBeGreaterThanOrEqual(0);
      expect(centre.r).toBeLessThanOrEqual(vw);
      expect(Math.abs((centre.l + centre.r) / 2 - vw / 2), 'and centred').toBeLessThan(6);
    };
    // At the start the first badge is in the middle and its neighbour shows on the right. The rail has an end, so nothing hangs to its left.
    let view = await measure();
    checkCentred(view, 0);
    expect(visible(view[1]), 'the next badge is partly visible').toBeGreaterThan(0.25);
    expect(visible(view[1]), 'but the middle badge stays the focus').toBeLessThan(0.75);
    await expect(page.locator('.lr-cap1')).toHaveText('Swipe to see each manager. Tap a badge for details.');
    // Partway along, a neighbour shows on each side.
    await page.locator('.lr-dot').nth(2).tap();
    await page.waitForFunction(() => document.querySelector('[data-slot="team-lanyard-rail"]')?.getAttribute('data-active') === '2');
    await page.waitForTimeout(700);
    view = await measure();
    checkCentred(view, 2);
    for (const i of [1, 3]) { expect(visible(view[i]), `badge ${i + 1} is partly visible beside the middle one`).toBeGreaterThan(0.25); expect(visible(view[i])).toBeLessThan(0.75); }
    await ctx.close();
  });

  test('tapping a neighbour brings it to the middle without turning it over', async ({ browser }, info) => {
    test.skip(modeFor(info.project.use.viewport.width) !== 'carousel', 'touch behaviour');
    const { ctx, page } = await touchContext(browser, info);
    await mount(page);
    const vw = info.project.use.viewport.width;
    const target = await page.evaluate((vw) => { const bs = [...document.querySelectorAll('[data-badge]')]; const i = bs.findIndex((b, k) => k > 0 && b.getBoundingClientRect().left > vw / 2 && b.getBoundingClientRect().left < vw - 20); const r = bs[i].getBoundingClientRect(); return { i, x: Math.min(vw - 6, r.left + 30), y: r.top + r.height / 2 }; }, vw);
    expect(target.i).toBeGreaterThan(0);
    await page.touchscreen.tap(target.x, target.y);
    await page.waitForTimeout(1200);
    await expect(page.locator(RAIL)).toHaveAttribute('data-active', String(target.i));
    await expect(page.locator(RAIL)).toHaveAttribute('data-flipped', '');
    const box = await page.locator(`[data-badge="${target.i}"]`).boundingBox();
    expect(Math.abs(box.x + box.width / 2 - vw / 2), 'it is now in the middle (the resting tilt shifts the box a little)').toBeLessThan(14);
    await ctx.close();
  });
});

test.describe('lanyard: reduced motion and no JavaScript', () => {
  test('reduced motion: a flip is instant, nothing animates, and no animation loop is left running', async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf += 1; return o(cb); }; });
    await mount(page, { settle: 800 });
    const base = await page.evaluate(() => window.__raf);
    await page.locator('[data-badge="1"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    // the rail sets the turn on the flip element; the carousel on the turn wrapper inside it
    const flip = await page.locator('[data-flip], .lr-turn').nth(1).evaluate((el) => el.style.transform || el.querySelector('.lr-turn')?.style.transform || '');
    const turned = await page.evaluate(() => [...document.querySelectorAll('[data-flip]')].map((el) => el.style.transform + ' ' + (el.querySelector('.lr-turn')?.style.transform ?? '')));
    expect(turned.join('|'), 'turned over at once, with no spring').toMatch(/rotateY\(180(\.0+)?deg\)/);
    expect(await page.evaluate(() => window.__raf), 'no animation frames were needed').toBe(base);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.locator('[data-links] a').first()).toBeVisible({ timeout: 1500 });
    await ctx.close();
  });

  test('JavaScript off: the rail is hidden and the contact list carries everything', async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('[data-lanyard-reserve]')).toBeHidden();
    await expect(page.locator('[data-managers] li')).toHaveCount(6);
    await expect(page.locator('[data-managers] li').first()).toBeVisible();
    await ctx.close();
  });

  test('before it starts the page shows nothing stacked: the empty rail holds its space, and starting moves nothing', async ({ page }) => {
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    const pending = await page.locator(RAIL).evaluate((el) => ({ mode: el.dataset.mode, h: Math.round(el.getBoundingClientRect().height), kids: el.children.length }));
    expect(pending.mode).toBe('pending');
    expect(pending.kids, 'nothing is drawn before it measures itself').toBe(0);
    expect(pending.h, 'but its space is held').toBeGreaterThan(400);
    await page.waitForTimeout(800);
    const clsBefore = await page.evaluate(() => window.__cls); // whatever the rest of the page did while loading
    await page.evaluate(() => document.querySelector('[data-lanyard-reserve]').scrollIntoView({ block: 'start' }));
    await page.waitForSelector(READY);
    await page.waitForTimeout(1500);
    const after = await page.locator(RAIL).evaluate((el) => Math.round(el.getBoundingClientRect().height));
    expect(Math.abs(after - pending.h), 'the section height changes by 2px or less when it starts').toBeLessThanOrEqual(2);
    expect((await page.evaluate(() => window.__cls)) - clsBefore, 'starting the rail adds no layout shift').toBeLessThanOrEqual(0.005);
  });
});

test.describe('lanyard: events, accessibility and performance', () => {
  test('events: turning a badge over and using a contact link send only a service id, never a person', async ({ page }) => {
    await mount(page);
    await page.evaluate(() => { window.__e = []; addEventListener('grow:analytics', (e) => window.__e.push(e.detail)); });
    await page.locator('[data-badge="0"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-links] a').nth(1)).toBeVisible({ timeout: 4000 });
    await page.waitForTimeout(500);
    await page.locator('[data-links] a').nth(1).click({ trial: false }).catch(() => {});
    await page.locator('[data-links] a').nth(2).click().catch(() => {});
    const events = await page.evaluate(() => window.__e);
    const names = events.map((e) => e.event);
    expect(names).toContain('disclosure_opened');
    expect(events.find((e) => e.event === 'disclosure_opened').props).toEqual({ route: 'riverside' });
    expect(names).toContain('email_clicked');
    expect(names).toContain('phone_clicked');
    expect(JSON.stringify(events.map((e) => e.props))).not.toMatch(/Name to be supplied|@clarkston|\d{5}/);
  });

  test('axe: no serious or critical issue with the rail running, and with a badge turned over', async ({ page }) => {
    await mount(page);
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    let r = await new AxeBuilder({ page }).include('[data-lanyard-reserve]').withTags(tags).analyze();
    expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' | ' + (n.any[0]?.message ?? n.failureSummary)).join(' ## ')}`)).toEqual([]);
    await page.locator('[data-badge="0"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    r = await new AxeBuilder({ page }).include('[data-lanyard-reserve]').withTags(tags).analyze();
    expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' | ' + (n.any[0]?.message ?? n.failureSummary)).join(' ## ')}`)).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, 'no horizontal overflow with the rail running').toBeLessThanOrEqual(0);
  });

  test('performance: under a 4x CPU slowdown, dragging stays smooth (frame times recorded)', async ({ page }, info) => {
    const cdp = await page.context().newCDPSession(page);
    await mount(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const box = await page.locator('[data-badge]').nth(modeFor(info.project.use.viewport.width) === 'rail' ? 2 : 0).boundingBox();
    await page.evaluate(() => { window.__frames = []; window.__stop = false; const loop = (t) => { window.__frames.push(t); if (!window.__stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    const cx = box.x + box.width * 0.6, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 1; i <= 40; i++) { await page.mouse.move(cx + (i % 2 ? 1 : -1) * i * 3, cy, { steps: 1 }); await page.waitForTimeout(25); }
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const frames = await page.evaluate(() => { window.__stop = true; return window.__frames; });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const d = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
    const q = (p) => Math.round(d[Math.min(d.length - 1, Math.floor(d.length * p))] * 10) / 10;
    const stats = { throttle: '4x CPU', frames: frames.length, medianMs: q(0.5), p95Ms: q(0.95), maxMs: q(1), fpsMedian: Math.round(1000 / q(0.5)) };
    fs.writeFileSync(path.join(results, `lanyard-frames-${info.project.metadata.viewport.width}.json`), JSON.stringify({ note: 'Headless Chromium, 4x CPU throttle, scripted mouse drag. Lab data, not a device test.', mode: modeFor(info.project.use.viewport.width), ...stats }, null, 2));
    expect(frames.length).toBeGreaterThan(20);
    expect(stats.p95Ms, 'the 95th percentile frame is under 80ms even at 4x slowdown').toBeLessThan(80);
  });
});
