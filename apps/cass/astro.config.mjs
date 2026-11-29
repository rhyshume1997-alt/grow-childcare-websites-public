// CASS app. Owned by the CASS builder.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { getSite } from '@grow/config';

export default defineConfig({
  site: getSite('cass').origin,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react()],
  vite: { ssr: { noExternal: [/^@grow\//] } },
  devToolbar: { enabled: false },
});
