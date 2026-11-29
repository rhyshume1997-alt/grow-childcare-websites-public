// CASS-specific browser tests at the five agreed viewports. Serves apps/cass/dist on the assigned preview port (4302).
// Run: pnpm build:cass && pnpm exec playwright test -c apps/cass/e2e/playwright.config.mjs
import { defineConfig } from '@playwright/test';
import { VIEWPORTS, getSite } from '@grow/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { previewPort } = getSite('cass');

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  outputDir: path.join(REPO, 'test-results/cass'),
  reporter: [['list'], ['json', { outputFile: path.join(REPO, 'apps/cass/evidence/results/e2e-cass.json') }]],
  fullyParallel: true,
  retries: 0,
  use: { trace: 'off', screenshot: 'only-on-failure', deviceScaleFactor: 1 },
  webServer: {
    command: `node packages/testing/scripts/static-server.mjs apps/cass/dist ${previewPort}`,
    cwd: REPO,
    url: `http://127.0.0.1:${previewPort}/`,
    reuseExistingServer: true,
  },
  projects: VIEWPORTS.map((v) => ({
    name: `cass-extra@${v.width}`,
    metadata: { viewport: v },
    use: { baseURL: `http://127.0.0.1:${previewPort}`, viewport: { width: v.width, height: v.height }, browserName: 'chromium' },
  })),
});
