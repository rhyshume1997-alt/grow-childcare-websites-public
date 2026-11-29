// End-to-end, accessibility and layout tests for all three apps at the five agreed viewports.
// Serves each app's built dist/ locally. Run the builds first (pnpm build).
import { defineConfig } from '@playwright/test';
import { SITES, VIEWPORTS } from '@grow/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const only = process.env.GROW_APP ? [process.env.GROW_APP] : Object.keys(SITES);

export default defineConfig({
  testDir: './e2e',
  outputDir: path.join(REPO, 'test-results'),
  reporter: [['list'], ['json', { outputFile: path.join(REPO, 'reports/e2e/results.json') }]],
  fullyParallel: true,
  retries: 0,
  use: { trace: 'off', screenshot: 'only-on-failure', deviceScaleFactor: 1 },
  webServer: only.map((k) => ({
    command: `node packages/testing/scripts/static-server.mjs ${SITES[k].appDir}/dist ${SITES[k].previewPort}`,
    cwd: REPO,
    url: `http://127.0.0.1:${SITES[k].previewPort}/`,
    reuseExistingServer: true,
  })),
  projects: only.flatMap((k) => VIEWPORTS.map((v) => ({
    name: `${k}@${v.width}`,
    metadata: { site: k, viewport: v },
    use: { baseURL: `http://127.0.0.1:${SITES[k].previewPort}`, viewport: { width: v.width, height: v.height }, browserName: 'chromium' },
  }))),
});
