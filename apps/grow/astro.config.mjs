// Grow app. Owned by the Grow builder.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { getSite } from '@grow/config';

export default defineConfig({
  site: getSite('grow').origin,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react()],
  vite: { ssr: { noExternal: [/^@grow\//] } },
  devToolbar: { enabled: false },
});
