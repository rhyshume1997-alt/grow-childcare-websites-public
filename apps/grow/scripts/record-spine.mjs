// Evidence for the botanical spine: full-page screenshots (finished drawing, reduced motion), scroll recordings that
// show the stem growing and both service links being used, and a reduced-motion check. Local only: serves apps/grow/dist on 4303.
import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const shots = path.resolve(here, '../evidence/screenshots'), rec = path.resolve(here, '../evidence/recordings');
for (const d of [shots, rec]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
const tmp = path.join(rec, '_tmp'); fs.mkdirSync(tmp);
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const jpeg = (src, dst) => spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-q:v', '5', dst]);
try {
  // 1. full-page screenshots of the finished composition
  const PAGES = [['home', '/'], ['about', '/about'], ['careers', '/careers'], ['training', '/training'], ['team', '/team'], ['partnerships', '/partnerships'], ['staff', '/staff'], ['our-services', '/our-services'], ['contact', '/contact'], ['privacy', '/privacy']];
  const SHOTS = [...PAGES.flatMap(([n, r]) => [[`${n}-desktop-1440`, 1440, 900, r], [`${n}-mobile-390`, 390, 844, r]]), ['home-mobile-360', 360, 800, '/'], ['home-tablet-768', 768, 1024, '/']];
  for (const [name, w, h, route] of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303' + route); await page.waitForSelector('html.spine-on', { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(300);
    const png = path.join(tmp, name + '.png'); await page.screenshot({ path: png, fullPage: true });
    jpeg(png, path.join(shots, 'page-' + name + '.jpg')); await ctx.close();
  }
  // 1b. the opening screen only (what a visitor sees without scrolling), finished and under reduced motion
  for (const [name, w, h] of [['hero-first-screen-desktop-1440x900', 1440, 900], ['hero-first-screen-mobile-390x844', 390, 844], ['hero-first-screen-mobile-360x800', 360, 800], ['hero-first-screen-laptop-1100x800', 1100, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on'); await page.waitForTimeout(300);
    const png = path.join(tmp, name + '.png'); await page.screenshot({ path: png }); jpeg(png, path.join(shots, name + '.jpg')); await ctx.close();
  }
  // 1c. timed frames of the hero growing on load (contact sheet)
  for (const [name, w, h] of [['hero-growth-frames-desktop', 1440, 900], ['hero-growth-frames-mobile', 390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/', { waitUntil: 'commit' }); const t0 = Date.now(); const files = [];
    for (const t of [700, 1500, 2300, 3100, 4000, 6200]) { await page.waitForTimeout(Math.max(0, t - (Date.now() - t0))); const f = path.join(tmp, `${name}-${t}.png`); await page.screenshot({ path: f }); files.push(f); }
    const cols = 3, tw = Math.round(w / (w > 800 ? 3 : 2)), th = Math.round((h * tw) / w);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}:v]scale=${tw}:${th}[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|')}[o]`, '-map', '[o]', '-frames:v', '1', '-q:v', '5', path.join(shots, name + '.jpg')]);
    await ctx.close();
  }
  // 2. scroll recordings: the stem grows as the visitor scrolls, then both service links are used
  for (const [name, w, h] of [['spine-scroll-desktop-1440x900', 1440, 900], ['spine-scroll-mobile-390x844', 390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference', recordVideo: { dir: tmp, size: { width: w, height: h } } });
    const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on'); await page.waitForTimeout(6800); // the hero plant grows once on load
    for (const key of ['cass', 'wedding']) { const l = page.locator(`.hero-label[data-svc="${key}"]:visible`); await l.hover(); await page.waitForTimeout(800); await l.focus(); await page.waitForTimeout(700); await page.mouse.move(2, 2); }
    await page.waitForTimeout(500);
    const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const stop = await page.evaluate(() => { const li = document.querySelectorAll('[data-service]'); return li[li.length - 1].getBoundingClientRect().bottom + scrollY - innerHeight + 120; });
    const end = Math.min(H, stop);
    for (let y = 0; y <= end; y += 14) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(24); }
    await page.waitForTimeout(1200);
    for (const key of ['cass', 'wedding']) { const l = page.locator(`.branch-link[data-svc="${key}"]`); await l.scrollIntoViewIfNeeded(); await l.hover(); await page.waitForTimeout(900); await l.focus(); await page.waitForTimeout(900); await page.mouse.move(2, 2); }
    await page.waitForTimeout(500);
    await page.locator('.branch-link[data-svc="wedding"]').click(); await page.waitForTimeout(1600); // the unconfirmed route lands on the enquiry, never an invented domain
    const v = page.video(); await ctx.close();
    const dst = path.join(rec, name + '.mp4');
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', await v.path(), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-movflags', '+faststart', dst]);
    const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], { encoding: 'utf8' });
    console.log(name, 'duration s:', (+p.stdout).toFixed(1), 'KB:', Math.round(fs.statSync(dst).size / 1024));
  }
  // 3a. both links, both ways (branch end and the normal visible button): where they point, keyboard reach, and what a click does
  { const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
    const external = []; await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { external.push(r.request().url()); r.fulfill({ status: 200, contentType: 'text/html', body: '<title>external site (stubbed offline)</title>' }); });
    const rows = [];
    for (const key of ['cass', 'wedding']) for (const kind of ['hero-name', 'branch-link', 'button']) {
      await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on');
      const sel = kind === 'hero-name' ? `.hero-label[data-svc="${key}"]:visible` : kind === 'branch-link' ? `.branch-link[data-svc="${key}"]` : `#${key} .btn, #${key} .pending a`;
      const el = page.locator(sel).first(); const href = await el.getAttribute('href');
      await el.focus(); const focused = await el.evaluate((e) => e === document.activeElement);
      let tabbable = false; await page.evaluate(() => document.body.focus());
      for (let i = 0; i < 150 && !tabbable; i++) { await page.keyboard.press('Tab'); tabbable = await el.evaluate((e) => e === document.activeElement); }
      const role = await el.evaluate((e) => e.tagName.toLowerCase()); await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(500);
      rows.push({ service: key, link: kind, href, role, focusable: focused, reachedByTab: tabbable, afterClickUrl: page.url(), unconfirmedMarked: kind !== 'button' && key === 'wedding' ? await page.goBack().then(() => page.locator(kind === 'hero-name' ? '.hero-label[data-svc="wedding"]:visible .draft' : '.branch-link[data-svc="wedding"] .draft').count()).catch(() => -1) : null });
    }
    fs.writeFileSync(path.resolve(here, '../evidence/links-check.json'), JSON.stringify({ externalRequestsStubbed: [...new Set(external)], rows }, null, 1)); console.log(JSON.stringify(rows.map((r) => [r.service, r.link, r.afterClickUrl, r.reachedByTab])));
    await ctx.close(); }
  // 3. a short numeric record of growth against scroll, for the write-up
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on'); await page.waitForTimeout(1500);
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight); const rows = [];
  for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) { await page.evaluate((y) => scrollTo(0, y), H * f); await page.waitForTimeout(1800); rows.push({ scrollPx: Math.round(H * f), grown: +(await page.evaluate(() => { const ps = [...document.querySelectorAll('.spine-ink path.stem')]; return ps.reduce((a, p) => a + (1 - parseFloat(p.style.strokeDashoffset || '1')), 0) / ps.length; })).toFixed(2) }); }
  fs.writeFileSync(path.resolve(here, '../evidence/spine-growth-vs-scroll.json'), JSON.stringify(rows, null, 1)); console.log(JSON.stringify(rows));
  await ctx.close();
} finally { await browser.close(); server.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
