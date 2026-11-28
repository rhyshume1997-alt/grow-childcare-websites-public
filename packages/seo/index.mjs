// Technical SEO helpers shared by all three sites. No visual output.
import { absoluteUrl, getSite, siteEnv } from '@grow/config';

export function robotsTxt(siteKey, env = process.env) {
  if (siteEnv(env) !== 'production') {
    return 'User-agent: *\nDisallow: /\n'; // previews and prototypes are never crawled
  }
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(siteKey, '/sitemap.xml')}\n`;
}

export function sitemapXml(siteKey, paths) {
  const seen = new Set();
  const urls = paths.map((p) => absoluteUrl(siteKey, p)).filter((u) => (seen.has(u) ? false : seen.add(u)));
  const body = urls.map((u) => `  <url><loc>${escapeXml(u)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// JSON-LD builders. Only pass values that come from the facts register.
// Relationship properties (parentOrganization / subOrganization) must only be used once the relationship is verified.
export const jsonld = {
  organization({ siteKey, name, email, telephone, sameAs, parentOrganization, subOrganization }) {
    return clean({ '@context': 'https://schema.org', '@type': 'Organization', '@id': absoluteUrl(siteKey, '/') + '#organization',
      name, url: absoluteUrl(siteKey, '/'), email, telephone, sameAs, parentOrganization, subOrganization });
  },
  childCare({ siteKey, id, name, address, telephone, email, areaServed, openingHoursSpecification }) {
    return clean({ '@context': 'https://schema.org', '@type': 'ChildCare', '@id': absoluteUrl(siteKey, '/') + `#${id}`,
      name, address, telephone, email, areaServed, openingHoursSpecification });
  },
  service({ siteKey, name, description, provider, areaServed }) {
    return clean({ '@context': 'https://schema.org', '@type': 'Service', name, description, provider, areaServed, url: absoluteUrl(siteKey, '/') });
  },
  breadcrumbs(siteKey, trail) {
    return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: absoluteUrl(siteKey, t.path) })) };
  },
  faqPage(items) {
    // Only for questions and answers visible on the page. Valid markup; rich results are not promised.
    return { '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: items.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })) };
  },
  webSite(siteKey) {
    return { '@context': 'https://schema.org', '@type': 'WebSite', name: getSite(siteKey).name, url: absoluteUrl(siteKey, '/') };
  },
};

function clean(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)));
}

export function seoMeta({ siteKey, path, title, description, env = process.env }) {
  if (!title || !description) throw new Error(`SeoHead needs a title and description (${siteKey} ${path})`);
  // Google trims titles at roughly 60 characters (SEO research). Aim for 60 or fewer. Over 70 fails.
  if (title.length > 70) throw new Error(`Title over 70 characters on ${siteKey} ${path}: "${title}"`);
  if (description.length > 160) throw new Error(`Description over 160 characters on ${siteKey} ${path}`);
  return { canonical: absoluteUrl(siteKey, path), robots: siteEnv(env) === 'production' ? 'index, follow' : 'noindex, nofollow' };
}
