// Records the Mix staff lanyard on a phone sized screen (390 wide) after the refinement: the 44px position dots with their wider spacing,
// a swipe, turning a badge over and back, and the badge names in the Mix heading font. Synthetic touch (Chrome DevTools Protocol), with a white
// circle at every touch point. This is Chromium with emulated touch, not a real handset.
// Usage: pnpm build:cass && node apps/cass/evidence/record-refinement-lanyard.mjs [outDir]
// Writes refinement-lanyard-mix-390.webm and (when ffmpeg is installed) .mp4.
import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(process.argv[2] || path.join(here, 'recordings'));
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(out, '.rec-'));
const PORT = 4304;
const server = spawn('node', ['packages/testing/scripts/static-server.mjs', 'apps/cass/dist', String(PORT)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const W = 390, H = 844;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, recordVideo: { dir: tmp, size: { width: W, height: H } } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.addInitScript(() => {
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;z-index:99999;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(38,63,53,.85);pointer-events:none;display:none';
  const add = () => document.documentElement.appendChild(dot);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  const show = (e) => { const t = e.touches[0] || e.changedTouches[0]; if (!t) return; dot.style.display = 'block'; dot.style.left = t.clientX + 'px'; dot.style.top = t.clientY + 'px'; };
  addEventListener('touchstart', show, { capture: true, passive: true });
  addEventListener('touchmove', show, { capture: true, passive: true });
  const hide = () => { setTimeout(() => { dot.style.display = 'none'; }, 160); };
  addEventListener('touchend', hide, { capture: true, passive: true });
  addEventListener('touchcancel', hide, { capture: true, passive: true });
});
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
async function swipe(from, to, ms = 420, steps = 22) {
  await touch('touchStart', from.x, from.y);
  for (let i = 1; i <= steps; i++) { await touch('touchMove', from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps); await page.waitForTimeout(ms / steps); }
  await touch('touchEnd');
}
async function tap(x, y) { await touch('touchStart', x, y); await page.waitForTimeout(90); await touch('touchEnd'); }

try {
  await page.goto(`http://127.0.0.1:${PORT}/mix`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('.lr-dot');
  await page.waitForTimeout(1500);
  const dotBox = async (i) => page.locator('.lr-dot').nth(i).boundingBox();
  // the position dots: tap the far edge of one, then another, then the first again (44px boxes, none overlapping)
  for (const [i, fx] of [[4, 0.9], [2, 0.1], [5, 0.9], [0, 0.1]]) { const d = await dotBox(i); await tap(d.x + d.width * fx, d.y + d.height / 2); await page.waitForTimeout(1300); }
  // a swipe moves one badge
  const rail = await page.locator('[data-scroller]').boundingBox(); const y = rail.y + rail.height * 0.55;
  await swipe({ x: rail.x + rail.width * 0.7, y }, { x: rail.x + rail.width * 0.3, y }); await page.waitForTimeout(1200);
  // turn the middle badge over, then back
  const active = await page.evaluate(() => [...document.querySelectorAll('.lr-dot')].findIndex((d) => d.getAttribute('aria-current') === 'true'));
  const c = await page.locator(`[data-badge="${active}"]`).boundingBox();
  await tap(c.x + c.width / 2, c.y + c.height * 0.62); await page.waitForTimeout(1800);
  const back = await page.locator(`[data-lanyard="${active}"] [data-turn-back]`).boundingBox();
  await tap(back.x + back.width / 2, back.y + back.height / 2); await page.waitForTimeout(1500);
} finally {
  await ctx.close();
  await browser.close();
  server.kill();
}
const vid = fs.readdirSync(tmp).find((f) => f.endsWith('.webm'));
fs.renameSync(path.join(tmp, vid), path.join(out, 'refinement-lanyard-mix-390.webm'));
fs.rmSync(tmp, { recursive: true, force: true });
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(out, 'refinement-lanyard-mix-390.webm'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-crf', '30', path.join(out, 'refinement-lanyard-mix-390.mp4')]);
console.log(ff.status === 0 ? 'wrote webm and mp4' : 'wrote webm (ffmpeg not available for mp4)');
