// Prices. The values are editable, and real amounts are never needed in this repository.
//  1. src/data/pricing.json holds the structure, the labels and the effective dates. Its amounts stay empty while approvedForRepo is false,
//     because the repository is public. When the owner approves publishing, set approvedForRepo to true and type the amounts in.
//  2. Or keep the amounts out of the repository altogether: set the private build setting CASS_PRICING_JSON (see CONTENT-GUIDE.md).
//     Those amounts are merged in at build time and never written to a file here.
// Every problem is reported in plain words and stops the build, so a typo cannot go live.
export type Cell = { value: string | null; status: string; source: string | null };
export interface PricingData {
  approvedForRepo: boolean;
  periods: Record<string, { label: string; effective: Cell }>;
  rows: Record<string, { label: string; per: string } & Record<string, unknown>>;
}
const STATUSES = ['missing', 'unverified', 'verified', 'proposed'];
const periodIds = (d: PricingData) => Object.keys(d.periods);

export function checkPricing(d: PricingData, where = 'src/data/pricing.json'): string[] {
  const problems: string[] = [];
  const cells: [string, Cell][] = [];
  for (const [pid, p] of Object.entries(d.periods)) cells.push([`${where}: period "${pid}" effective date`, p.effective]);
  for (const [rid, r] of Object.entries(d.rows)) for (const pid of periodIds(d)) cells.push([`${where}: "${rid}" for "${pid}"`, r[pid] as Cell]);
  for (const [label, c] of cells) {
    if (!c || typeof c !== 'object') { problems.push(`${label} is missing.`); continue; }
    if (!STATUSES.includes(c.status)) problems.push(`${label} has an unknown status "${c.status}". Use missing, unverified or verified.`);
    if (c.value !== null && typeof c.value !== 'string') problems.push(`${label} must be text (for example "£0.00") or null.`);
    if (c.value === null && c.status !== 'missing') problems.push(`${label} has no value, so its status must be "missing".`);
    if (c.value !== null && c.status === 'missing') problems.push(`${label} has a value, so its status cannot be "missing". Use "unverified" until the owner has signed it off, then "verified".`);
    if (c.value !== null && c.status !== 'missing' && !c.source) problems.push(`${label} needs a source (who supplied it and when).`);
    if (typeof c.value === 'string' && c.value.length > 60) problems.push(`${label} is too long. Keep a price to a short line.`);
  }
  return problems;
}

// Amounts typed into the public file need the owner's approval. This is the gate.
export function amountsInRepo(d: PricingData): string[] {
  const out: string[] = [];
  for (const [rid, r] of Object.entries(d.rows)) for (const pid of periodIds(d)) if ((r[pid] as Cell)?.value !== null) out.push(`${rid}/${pid}`);
  return out;
}

// CASS_PRICING_JSON is a private build setting: { "rows": { "breakfast": { "current": "...", "revised": "..." } }, "effective": { "current": "...", "revised": "..." } }.
// A value may be text, or { value, status, source }. Text is treated as unverified until it is given a source.
export function applyPrivatePricing(base: PricingData, json: string | undefined): PricingData {
  if (!json) return base;
  let extra: { rows?: Record<string, Record<string, unknown>>; effective?: Record<string, unknown> };
  try { extra = JSON.parse(json); } catch { throw new Error('CASS_PRICING_JSON is not valid JSON. Nothing from it was used.'); }
  const next: PricingData = JSON.parse(JSON.stringify(base));
  const cellFrom = (v: unknown, label: string): Cell => {
    if (v === null) return { value: null, status: 'missing', source: null };
    if (typeof v === 'string') return { value: v, status: 'unverified', source: 'Supplied privately for this build' };
    if (v && typeof v === 'object') { const o = v as Partial<Cell>; return { value: o.value ?? null, status: o.status ?? 'unverified', source: o.source ?? 'Supplied privately for this build' }; }
    throw new Error(`CASS_PRICING_JSON: ${label} must be text, null or { value, status, source }.`);
  };
  for (const [rid, vals] of Object.entries(extra.rows ?? {})) {
    if (!next.rows[rid]) throw new Error(`CASS_PRICING_JSON: there is no price row called "${rid}". Rows are: ${Object.keys(next.rows).join(', ')}.`);
    for (const [pid, v] of Object.entries(vals)) {
      if (!next.periods[pid]) throw new Error(`CASS_PRICING_JSON: there is no period called "${pid}". Periods are: ${periodIds(next).join(', ')}.`);
      next.rows[rid][pid] = cellFrom(v, `${rid}/${pid}`);
    }
  }
  for (const [pid, v] of Object.entries(extra.effective ?? {})) {
    if (!next.periods[pid]) throw new Error(`CASS_PRICING_JSON: there is no period called "${pid}".`);
    next.periods[pid].effective = cellFrom(v, `effective ${pid}`);
  }
  const problems = checkPricing(next, 'CASS_PRICING_JSON');
  if (problems.length) throw new Error(problems.join(' '));
  return next;
}

export function loadPricing(file: PricingData, privateJson: string | undefined): PricingData {
  const problems = checkPricing(file);
  if (problems.length) throw new Error(problems.join(' '));
  const inRepo = amountsInRepo(file);
  if (inRepo.length && !file.approvedForRepo) {
    throw new Error(`src/data/pricing.json has amounts (${inRepo.join(', ')}) but approvedForRepo is false. This repository is public: set approvedForRepo to true only when the owner has approved publishing prices here, or use the private build setting CASS_PRICING_JSON instead.`);
  }
  return applyPrivatePricing(file, privateJson);
}
