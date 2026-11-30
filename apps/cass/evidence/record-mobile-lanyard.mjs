// Records the staff lanyard on a phone sized screen with synthetic touch (Chrome DevTools Protocol touch events).
// A white circle follows every touch point so a viewer can see what the finger did. This is Chromium with emulated touch,
// not a real handset: it shows the interaction and the movement, it is not a device test.
// Usage: pnpm build:cass && node apps/cass/evidence/record-mobile-lanyard.mjs [outDir]
// Writes mobile-lanyard.webm and (when ffmpeg is installed) mobile-lanyard.mp4.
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

const PORT = 4303;
const server = spawn('node', ['packages/testing/scripts/static-server.mjs', 'apps/cass/dist', String(PORT)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const W = 390, H = 844;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, recordVideo: { dir: tmp, size: { width: W, height: H } } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);

// Touch indicator, drawn by the page so it appears in the video.
await page.addInitScript(() => {
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;z-index:99999;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(38,63,53,.85);pointer-events:none;display:none;box-shadow:0 0 0 2px rgba(255,255,255,.6)';
  const add = () => document.documentElement.appendChild(dot);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  const show = (e) => { const t = e.touches[0] || e.changedTouches[0]; if (!t) return; dot.style.display = 'block'; dot.style.left = t.clientX + 'px'; dot.style.top = t.clientY + 'px'; };
  addEventListener('touchstart', show, { capture: true, passive: true });
  addEventListener('touchmove', show, { capture: true, passive: true });
  const hide = () => { setTimeout(() => { dot.style.display = 'none'; }, 160); };
  addEventListener('touchend', hide, { capture: true, passive: true });
  addEventListener('touchcancel', hide, { capture: true, passive: true });
});

async function touch(type, x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
}
async function swipe(from, to, ms = 520, steps = 26) {
  await touch('touchStart', from.x, from.y);
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    await page.waitForTimeout(ms / steps);
  }
  await touch('touchEnd');
}
async function tap(x, y) {
  await touch('touchStart', x, y);
  await page.waitForTimeout(90);
  await touch('touchEnd');
}

try {
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  // The page scrolls by finger down to the staff section, so the video shows the page is never held by the hero.
  await swipe({ x: 195, y: 640 }, { x: 195, y: 240 }, 600);
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
  await page.waitForTimeout(1600);

  const rail = page.locator('[data-scroller]');
  const box = async () => rail.boundingBox();
  const badge = (i) => page.locator(`[data-badge="${i}"]`).boundingBox();
  let b = await box();
  const midY = b.y + b.height * 0.55;
  const left = () => swipe({ x: b.x + b.width * 0.7, y: midY }, { x: b.x + b.width * 0.3, y: midY }, 360);
  const right = () => swipe({ x: b.x + b.width * 0.3, y: midY }, { x: b.x + b.width * 0.7, y: midY }, 360);
  // 1. Horizontal swipes, several each way, one badge at a time.
  for (let k = 0; k < 3; k++) { await left(); await page.waitForTimeout(900); }
  for (let k = 0; k < 2; k++) { await right(); await page.waitForTimeout(900); }
  // 2. Tap the middle badge to turn it over, then use Turn back.
  let c = await badge(1);
  await tap(c.x + c.width / 2, c.y + c.height * 0.62);
  await page.waitForTimeout(1800);
  // a tap on the back does not turn it back, and the Turn back control does
  await tap(c.x + c.width / 2, c.y + c.height * 0.35);
  await page.waitForTimeout(1200);
  const back = await page.locator('[data-lanyard="1"] [data-turn-back]').boundingBox();
  await tap(back.x + back.width / 2, back.y + back.height / 2);
  await page.waitForTimeout(1500);
  // 3. A swipe that starts on the middle badge does not flip it.
  await swipe({ x: c.x + c.width * 0.8, y: midY }, { x: c.x + c.width * 0.8 - 150, y: midY }, 360);
  await page.waitForTimeout(1300);
  // 4. Tap a neighbour: it comes to the middle, and does not turn over.
  c = await badge(2);
  await tap(Math.min(b.x + b.width - 8, c.x + c.width * 0.55), c.y + c.height * 0.62);
  await page.waitForTimeout(1500);
  // 5. Vertical scrolling that starts on a badge: the page scrolls, the lanyard does not move or flip. Up, then back down.
  c = await badge(2);
  await swipe({ x: c.x + c.width / 2, y: c.y + c.height * 0.6 }, { x: c.x + c.width / 2, y: c.y + c.height * 0.6 - 300 }, 600);
  await page.waitForTimeout(1000);
  await swipe({ x: 195, y: 300 }, { x: 195, y: 560 }, 600);
  await page.waitForTimeout(1000);
  // 6. An interrupted swipe (the browser cancels the touch): the rail settles on a badge, nothing flips.
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(500);
  b = await box();
  await touch('touchStart', b.x + b.width * 0.8, midY);
  for (let i = 1; i <= 9; i++) { await touch('touchMove', b.x + b.width * 0.8 - i * 12, midY); await page.waitForTimeout(24); }
  await touch('touchCancel');
  await page.waitForTimeout(1400);
  // 7. Rapid swipes back and forth.
  for (let k = 0; k < 6; k++) { await (k % 3 === 2 ? right() : left()); await page.waitForTimeout(110); }
  await page.waitForTimeout(1400);
} finally {
  await ctx.close(); // flushes the video
  await browser.close();
  server.kill();
}

const vid = fs.readdirSync(tmp).find((f) => f.endsWith('.webm'));
fs.renameSync(path.join(tmp, vid), path.join(out, 'mobile-lanyard.webm'));
fs.rmSync(tmp, { recursive: true, force: true });
const ff = spawnSync('ffmpeg', ['-version']);
if (ff.status === 0) {
  const webm = path.join(out, 'mobile-lanyard.webm');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-movflags', '+faststart', path.join(out, 'mobile-lanyard.mp4')]);
  // Playwright's own WebM is large: re-encode it smaller (about 1 MB) so the repo stays light.
  const small = path.join(out, 'small.webm');
  if (spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-an', '-row-mt', '1', small]).status === 0) fs.renameSync(small, webm);
}
console.log('recording written to', out);
