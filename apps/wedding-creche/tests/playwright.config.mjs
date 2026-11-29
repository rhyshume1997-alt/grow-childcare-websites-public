// Wedding Crèche interaction tests (app-owned). Run from the repo root after building:
//   pnpm build:wedding && pnpm exec playwright test -c apps/wedding-creche/tests/playwright.config.mjs
import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.mjs/,
  outputDir: path.join(REPO, 'test-results/wedding-interactions'),
  // Results go to the ignored reports/ folder, so CI runs never change tracked files. Copy into docs/evidence/ when updating the evidence.
  reporter: [['list'], ['json', { outputFile: path.join(REPO, 'reports/wedding-interactions/results.json') }]],
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4301', trace: 'off', locale: 'en-GB' },
  webServer: { command: 'node packages/testing/scripts/static-server.mjs apps/wedding-creche/dist 4301', cwd: REPO, url: 'http://127.0.0.1:4301/', reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
});
