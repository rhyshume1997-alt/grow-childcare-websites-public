// The Grow family: where Wedding Crèche Scotland links to its sister services. Owned by the Wedding Crèche builder.
// Previews link to the sister sites’ open preview aliases (the Lead, 9 Dec: Lesley can open them without a Vercel sign-in). A production build links to the
// domains in @grow/config and refuses to build until those domains are verified, so an unconfirmed address can't
// go live. The relationship itself is a proposal (grow.role_as_parent_brand in the facts register).
import { SITES, siteEnv } from '@grow/config';

const PREVIEW: Record<'grow' | 'cass', string> = {
  grow: 'https://gcw-grow-options.vercel.app',
  cass: 'https://gcw-cass-options.vercel.app',
};

export type FamilyLink = { key: 'grow' | 'cass'; name: string; href: string; preview: boolean };

export function familyLinks(env: Record<string, string | undefined> = process.env): FamilyLink[] {
  const production = siteEnv(env) === 'production';
  return (['grow', 'cass'] as const).map((key) => {
    const site = SITES[key];
    if (production && site.originStatus !== 'verified') {
      throw new Error(`Production build blocked: the ${site.name} domain (${site.origin}) is ${site.originStatus}, not verified.`);
    }
    return { key, name: site.name, href: `${production ? site.origin : PREVIEW[key]}/`, preview: !production };
  });
}
