// Records the hero growth as video: desktop, mobile, and reduced motion (which should show the finished plant at once).
// Output: apps/grow/evidence/recordings/*.mp4 (H.264). Local only: serves apps/grow/dist on 4303.
import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/recordings'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const tmp = path.join(out, '_tmp'); fs.mkdirSync(tmp);
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const jobs = [
  ['plant-growth-desktop-1440x900', { width: 1440, height: 900 }, false, 7000],
  ['plant-growth-mobile-390x844', { width: 390, height: 844 }, false, 7000],
  ['plant-reduced-motion-desktop-1440x900', { width: 1440, height: 900 }, true, 2500],
];
try {
  for (const [name, size, reduce, ms] of jobs) {
    const ctx = await browser.newContext({ viewport: size, reducedMotion: reduce ? 'reduce' : 'no-preference', recordVideo: { dir: tmp, size } });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(ms);
    const v = page.video(); await ctx.close();
    const src = await v.path();
    const dst = path.join(out, name + '.mp4');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', dst], { encoding: 'utf8' });
    if (r.status !== 0) console.error('ffmpeg failed', r.stderr);
    const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], { encoding: 'utf8' });
    console.log(name, 'duration s:', (+p.stdout).toFixed(1), 'size KB:', Math.round(fs.statSync(dst).size / 1024));
  }
} finally { await browser.close(); server.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
