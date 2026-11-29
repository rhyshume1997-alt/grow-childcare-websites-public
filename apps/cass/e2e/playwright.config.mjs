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
  // Ignored folder, so a run never changes a tracked file (CI runs this config). Copy results into evidence/results by hand when refreshing the evidence.
  reporter: [['list'], ['json', { outputFile: path.join(REPO, 'reports/cass-e2e/results.json') }]],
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
