// Validates facts/business.yaml and reports how far each site is from a production-safe state.
import { listFacts, validateFacts } from '@grow/facts';
const problems = validateFacts();
const facts = listFacts();
const counts = {};
for (const f of facts) counts[f.status] = (counts[f.status] || 0) + 1;
console.log(`facts: ${facts.length} total`, counts);
for (const p of problems) console.log('FAIL  ' + p);
const notVerified = facts.filter((f) => f.status !== 'verified').length;
console.log(`production readiness: ${facts.length - notVerified}/${facts.length} verified. A production build will fail while any rendered fact is not verified.`);
process.exit(problems.length ? 1 : 0);
