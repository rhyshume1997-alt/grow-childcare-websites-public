// Sets the version (plain, designed, mix, or root for the choose-a-version page) from the page address, so any component can ask
// Astro.locals.version and build links inside its own version. Runs for every static page at build time.
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware((context, next) => {
  const m = context.url.pathname.match(/^\/(plain|designed|mix)(?:\/|\.html$|$)/);
  const home = /^\/(index\.html)?$/.test(context.url.pathname); // the site address shows the designed version, the one design in this preview
  context.locals.version = (m?.[1] ?? (home ? 'designed' : 'root')) as 'plain' | 'designed' | 'mix' | 'root';
  return next();
});
