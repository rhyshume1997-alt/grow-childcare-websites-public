// Captures the hero drawing at set moments after page load (motion on), at desktop and mobile, plus reduced motion.
// Writes PNG frames to apps/grow/evidence/screenshots/growth. Local only.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/screenshots/growth');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const AT = [100, 600, 1200, 1800, 2400, 3000, 3600, 5000];
try {
  for (const [name, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await page.goto('http://127.0.0.1:4303/', { waitUntil: 'domcontentloaded' });
    const t0 = Date.now();
    for (const at of AT) {
      const wait = at - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
      await page.screenshot({ path: path.join(out, `${name}-${String(at).padStart(4, '0')}ms.jpg`), clip: name === 'desktop' ? { x: 0, y: 60, width: 1440, height: 760 } : { x: 0, y: 0, width: 390, height: 844 }, type: 'jpeg', quality: 86 });
    }
    await page.close();
  }
  const rm = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await rm.goto('http://127.0.0.1:4303/', { waitUntil: 'domcontentloaded' });
  await rm.screenshot({ path: path.join(out, 'desktop-reduced-motion-at-0ms.jpg'), clip: { x: 0, y: 60, width: 1440, height: 740 } });
  const rmm = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  await rmm.goto('http://127.0.0.1:4303/', { waitUntil: 'domcontentloaded' });
  await rmm.screenshot({ path: path.join(out, 'mobile-reduced-motion-at-0ms.jpg') });
} finally { await browser.close(); server.kill(); }
console.log('done');
