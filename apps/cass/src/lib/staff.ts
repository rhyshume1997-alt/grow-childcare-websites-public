// Staff names and roles. These are NEVER stored in this repository, because the repository is public.
// They come from a private build setting, CASS_STAFF_JSON, in the same way the prices come from CASS_PRICING_JSON (see CONTENT-GUIDE.md).
// With the setting absent the site shows the existing placeholders ("Name to be supplied"), so a build without it is complete and safe.
// Only names, roles and one short line about what each person does are loaded. Photographs, introductions and quotes are refused on purpose:
// they are added later, with CASS's approval, through the files in src/data.
// Every problem is reported in plain words and stops the build, so a typo cannot go live.
export type Audience = 'cass' | 'grow';
export interface StaffManager { name: string; role?: string }
export interface StaffCentral { name: string; title: string; does?: string; email?: string; audience: Audience[]; enquiries?: boolean }
export interface StaffSetting { managers: Record<string, StaffManager>; central: StaffCentral[] }
export interface ProfileLike { id: string; name: string | null; role: string; intro: string | null; photo: string | null; approvedBy: string | null }

const WHERE = 'CASS_STAFF_JSON';
const MANAGER_KEYS = ['name', 'role'];
const CENTRAL_KEYS = ['name', 'title', 'does', 'email', 'audience', 'enquiries'];
const REFUSED = ['photo', 'image', 'picture', 'intro', 'bio', 'biography', 'quote', 'tags'];
const NAME = /^[\p{L}][\p{L} '’.-]{1,59}$/u;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const APPROVED_BY = 'Owner, from the Family Handbook (private build setting)';

const plain = (v: unknown) => typeof v === 'string' && v.trim() === v && v.length > 0 && !/[<>\u0000-\u001f]/.test(v);

function checkKeys(label: string, o: Record<string, unknown>, allowed: string[], problems: string[]) {
  for (const k of Object.keys(o)) {
    if (REFUSED.includes(k)) problems.push(`${label} has "${k}". Photographs, introductions and quotes are not loaded this way: they are added later, with CASS's approval, in src/data.`);
    else if (!allowed.includes(k)) problems.push(`${label} has an unknown field "${k}". The fields are: ${allowed.join(', ')}.`);
  }
}

export function checkStaff(s: unknown, serviceIds: readonly string[]): string[] {
  const problems: string[] = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [`${WHERE} must be an object with "managers" and "central".`];
  const o = s as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!['managers', 'central'].includes(k)) problems.push(`${WHERE} has an unknown top level field "${k}". Use "managers" and "central".`);
  const managers = (o.managers ?? {}) as Record<string, unknown>;
  if (typeof managers !== 'object' || Array.isArray(managers) || managers === null) problems.push(`${WHERE}: "managers" must be an object keyed by service.`);
  else {
    for (const [id, m] of Object.entries(managers)) {
      const label = `${WHERE}: manager "${id}"`;
      if (!serviceIds.includes(id)) { problems.push(`${label} is not a service. The services are: ${serviceIds.join(', ')}.`); continue; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) { problems.push(`${label} must be an object with a name (and optionally a role).`); continue; }
      const r = m as Record<string, unknown>;
      checkKeys(label, r, MANAGER_KEYS, problems);
      if (typeof r.name !== 'string' || !NAME.test(r.name)) problems.push(`${label} needs a name: letters, spaces, apostrophes, hyphens and full stops, 2 to 60 characters.`);
      if (r.role !== undefined && (!plain(r.role) || (r.role as string).length > 60)) problems.push(`${label} has a role that is not short plain text (60 characters at most).`);
    }
  }
  const central = o.central ?? [];
  if (!Array.isArray(central)) problems.push(`${WHERE}: "central" must be a list.`);
  else {
    let enquiries = 0;
    central.forEach((p, i) => {
      const label = `${WHERE}: central person ${i + 1}`;
      if (!p || typeof p !== 'object' || Array.isArray(p)) { problems.push(`${label} must be an object.`); return; }
      const r = p as Record<string, unknown>;
      checkKeys(label, r, CENTRAL_KEYS, problems);
      if (typeof r.name !== 'string' || !NAME.test(r.name)) problems.push(`${label} needs a name: letters, spaces, apostrophes, hyphens and full stops, 2 to 60 characters.`);
      if (!plain(r.title) || (r.title as string).length > 60) problems.push(`${label} needs a title in short plain text (60 characters at most).`);
      if (r.does !== undefined && (!plain(r.does) || (r.does as string).length > 200)) problems.push(`${label} has a "does" line that is not plain text of 200 characters or fewer.`);
      if (r.email !== undefined && (typeof r.email !== 'string' || !EMAIL.test(r.email))) problems.push(`${label} has an email address that does not look right.`);
      const a = r.audience;
      if (!Array.isArray(a) || a.length === 0 || a.some((x) => x !== 'cass' && x !== 'grow') || new Set(a).size !== a.length) problems.push(`${label} needs "audience": a list of "cass" and/or "grow". Only people with "cass" are shown on this site.`);
      if (r.enquiries === true) {
        enquiries++;
        if (!Array.isArray(a) || !a.includes('cass')) problems.push(`${label} is marked as the enquiries contact, so its audience must include "cass".`);
      } else if (r.enquiries !== undefined && r.enquiries !== false) problems.push(`${label} has "enquiries" that is not true or false.`);
    });
    if (enquiries > 1) problems.push(`${WHERE}: only one person can be the enquiries contact.`);
  }
  return problems;
}

export function parseStaff(json: string | undefined, serviceIds: readonly string[]): StaffSetting | null {
  if (!json) return null;
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new Error(`${WHERE} is not valid JSON. Nothing from it was used.`); }
  const problems = checkStaff(raw, serviceIds);
  if (problems.length) throw new Error(problems.join(' '));
  const o = raw as { managers?: Record<string, StaffManager>; central?: StaffCentral[] };
  return { managers: o.managers ?? {}, central: o.central ?? [] };
}

// Fills in the manager profiles that the setting names. A profile it does not name keeps its placeholder.
export function applyStaff<T extends ProfileLike>(profiles: T[], setting: StaffSetting | null): T[] {
  if (!setting) return profiles;
  return profiles.map((p) => {
    const m = setting.managers[p.id];
    return m ? { ...p, name: m.name, role: m.role ?? p.role, approvedBy: p.approvedBy ?? APPROVED_BY } : p;
  });
}

// The people to show on this site: only those whose audience includes it.
export function centralFor(setting: StaffSetting | null, site: Audience): StaffCentral[] {
  return (setting?.central ?? []).filter((p) => p.audience.includes(site));
}
