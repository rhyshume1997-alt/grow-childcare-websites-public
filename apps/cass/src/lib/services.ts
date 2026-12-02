// What every version needs to show for each of the six services, worked out once from the facts. The facts themselves stay in the register
// and in src/data. This only decides which fact paths to use for a service (for example whether it runs breakfast club).
import { SERVICE_IDS, fact, offersOf, offersPath } from './cass';
import inspections from '../data/inspections.json';

// "Carolside Primary School" and "Busby Primary School" become "Carolside or Busby Primary School". One school stays as it is.
export function schoolsPhrase(names: string[]): string {
  const stems = names.map((n) => n.replace(/ Primary School$/, ''));
  return `${stems.join(' or ')} Primary School`;
}

export function serviceRows() {
  return SERVICE_IDS.map((id) => {
    const offers = offersOf(id);
    const schools = fact(`cass.directory.services.${id}.schools`).value as string[];
    const ci = inspections.services.find((s) => s.id === id);
    return {
      id,
      name: String(fact(`cass.directory.services.${id}.name`).value),
      schools,
      schoolsText: schoolsPhrase(schools),
      email: fact(`route.${id}.inbox`),
      phone: fact(`cass.directory.services.${id}.phone`),
      offersPath: offersPath(id),
      basePath: fact(`local.svc.${id}.base`).status === 'missing' ? `cass.directory.services.${id}.venue` : `local.svc.${id}.base`,
      breakfast: offers.some((o) => /breakfast/i.test(o)),
      after: offers.some((o) => /after school/i.test(o)),
      ciNumber: (ci?.registrationNumber as string | undefined) ?? null,
      ciConfirmed: ci?.registrationStatus === 'verified',
      ciReport: (ci?.reportUrl as string | null | undefined) ?? null,
    };
  });
}
