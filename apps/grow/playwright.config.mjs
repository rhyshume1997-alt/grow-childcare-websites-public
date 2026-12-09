// Grow-specific tests (the shared suite is packages/testing). Run: pnpm build:grow && pnpm exec playwright test -c apps/grow/playwright.config.mjs
import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export default defineConfig({
  testDir: './tests',
  outputDir: path.join(repo, 'test-results/grow-own'),
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4303', trace: 'off' },
  webServer: { command: 'node packages/testing/scripts/static-server.mjs apps/grow/dist 4303', cwd: repo, url: 'http://127.0.0.1:4303/', reuseExistingServer: true },
  projects: (process.env.GROW_ALT_VERSIONS === 'on' ? ['designed', 'plain', 'mix'] : ['designed']).flatMap((version) => [{ name: `${version}-mobile`, metadata: { version }, use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } }, { name: `${version}-desktop`, metadata: { version }, use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } }]),
});
