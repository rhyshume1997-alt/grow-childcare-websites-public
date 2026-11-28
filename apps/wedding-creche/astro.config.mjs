// Wedding Crèche app. Owned by the Wedding Crèche builder.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { getSite } from '@grow/config';

export default defineConfig({
  site: getSite('wedding-creche').origin,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react()],
  vite: { ssr: { noExternal: [/^@grow\//] } },
  devToolbar: { enabled: false },
});
