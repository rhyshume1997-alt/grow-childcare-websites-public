// Records the staff lanyard on a phone sized screen with synthetic touch (Chrome DevTools Protocol touch events).
// A white circle follows every touch point so a viewer can see what the finger did. This is Chromium with emulated touch,
// not a real handset: it shows the interaction and the physics, it is not a device test.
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
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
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
  // Page scroll by finger first, so the video shows the page is not held by the hero.
  await swipe({ x: 195, y: 640 }, { x: 195, y: 240 }, 600);
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center' }));
  await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
  await page.waitForTimeout(1800);

  const rail = page.locator('[data-slot="team-lanyard-rail"]');
  const box = async () => (await rail.boundingBox());
  let b = await box();
  const midY = b.y + b.height * 0.55;
  // 1. Swipe to the next manager, twice, then back once.
  await swipe({ x: b.x + b.width * 0.78, y: midY }, { x: b.x + b.width * 0.22, y: midY });
  await page.waitForTimeout(1400);
  await swipe({ x: b.x + b.width * 0.78, y: midY }, { x: b.x + b.width * 0.22, y: midY });
  await page.waitForTimeout(1400);
  await swipe({ x: b.x + b.width * 0.22, y: midY }, { x: b.x + b.width * 0.78, y: midY });
  await page.waitForTimeout(1400);
  // 2. Tap the middle badge to turn it over, then tap again to turn it back.
  b = await box();
  await tap(b.x + b.width / 2, b.y + b.height * 0.62);
  await page.waitForTimeout(2200);
  await tap(b.x + b.width / 2, b.y + b.height * 0.62);
  await page.waitForTimeout(1800);
  // 3. Tap a neighbour to bring it to the middle.
  await tap(b.x + b.width * 0.93, b.y + b.height * 0.62);
  await page.waitForTimeout(1800);
  // 4. A vertical swipe that starts on a badge scrolls the page (the lanyard does not trap it).
  await swipe({ x: b.x + b.width / 2, y: b.y + b.height * 0.6 }, { x: b.x + b.width / 2, y: b.y + b.height * 0.6 - 300 }, 600);
  await page.waitForTimeout(1200);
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
}
console.log('recording written to', out);
