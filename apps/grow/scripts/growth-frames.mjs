// Captures the growth drawing at set moments after it scrolls into view (motion on), at desktop and mobile.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/screenshots/growth'); fs.mkdirSync(out, { recursive: true });
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
try {
  for (const [name, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await page.goto('http://127.0.0.1:4303/', { waitUntil: 'networkidle' });
    const y = await page.locator('#services-h').evaluate((e) => e.getBoundingClientRect().top + scrollY - 20);
    await page.evaluate((y) => window.scrollTo(0, y), y);
    let t = 0;
    for (const at of [150, 700, 1400, 3000]) { await page.waitForTimeout(at - t); t = at; await page.screenshot({ path: path.join(out, `${name}-${String(at).padStart(4, '0')}ms.png`) }); }
  }
} finally { await browser.close(); server.kill(); }
