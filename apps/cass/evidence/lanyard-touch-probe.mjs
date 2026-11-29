// Measures the staff lanyard under real (DevTools) touch swipes on a phone sized, mobile emulated page with the CPU slowed 4x.
// EMULATED, in desktop Chromium. Not a handset: absolute numbers are lab numbers, the comparison between two builds is what means something.
// There is deliberately no in-page requestAnimationFrame sampler: it would force a main thread frame every frame and distort the result.
//
//   node apps/cass/evidence/lanyard-touch-probe.mjs <distDir> <label> [widths=360,390,430] [runs=3] > result.json
//
// To compare with the old custom physics carousel, build commit 80f3a4b in a worktree (pnpm build:cass) and pass its apps/cass/dist.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const [dist = 'apps/cass/dist', label = 'build', widthArg = '360,390,430', runsArg = '3'] = process.argv.slice(2);
const widths = widthArg.split(',').map(Number);
const runs = Number(runsArg);
const THROTTLE = 4;

async function once(port, W) {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
    await page.waitForTimeout(1800);
    const box = await page.locator('[data-slot="team-lanyard-rail"]').boundingBox();
    const y = box.y + box.height * 0.5;
    const touch = (t, x, yy) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y: yy }] });
    const swipe = async (a, c) => { await touch('touchStart', a, y); for (let i = 1; i <= 15; i++) { await touch('touchMove', a + ((c - a) * i) / 15, y); await page.waitForTimeout(20); } await touch('touchEnd'); };
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    await cdp.send('Performance.enable');
    const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const m0 = await read();
    await b.startTracing(page, { categories: ['toplevel', 'cc', 'devtools.timeline', 'blink'] });
    for (let k = 0; k < 6; k++) { await swipe(box.x + box.width * 0.7, box.x + box.width * 0.3); await page.waitForTimeout(350); }
    for (let k = 0; k < 6; k++) { await swipe(box.x + box.width * 0.3, box.x + box.width * 0.7); await page.waitForTimeout(350); }
    await page.waitForTimeout(1200);
    const buf = await b.stopTracing();
    const m1 = await read();
    const ev = JSON.parse(buf.toString()).traceEvents || [];
    const frames = ev.filter((e) => e.name === 'ProxyMain::BeginMainFrame' && e.ph === 'X');
    return {
      mainThreadBusyMs: Math.round((m1.TaskDuration - m0.TaskDuration) * 1000),
      scriptMs: Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000),
      styleRecalcMs: Math.round((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000),
      layoutMs: Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000),
      mainFrames: frames.length,
      mainFrameMsTotal: Math.round(frames.reduce((a, e) => a + e.dur / 1000, 0)),
      mainFrameMsMax: Math.round(Math.max(0, ...frames.map((e) => e.dur / 1000))),
    };
  } finally { await b.close(); }
}

const port = 4400 + Math.floor(Math.random() * 90);
const srv = spawn('node', ['packages/testing/scripts/static-server.mjs', dist, String(port)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const out = { label, dist, cpuSlowdown: THROTTLE, emulated: true, swipes: '12 swipes (6 each way), real DevTools touch events, 15 moves each', byWidth: {} };
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const W of widths) {
  const all = [];
  for (let r = 0; r < runs; r++) all.push(await once(port, W));
  const keys = Object.keys(all[0]);
  out.byWidth[W] = { runs: all, median: Object.fromEntries(keys.map((k) => [k, med(all.map((x) => x[k]))])) };
}
srv.kill();
console.log(JSON.stringify(out, null, 2));
