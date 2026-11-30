// What every version needs to show for each of the six services, worked out once from the facts. The facts themselves stay in the register
// and in src/data. This only decides which fact paths to use for a service (for example whether it runs breakfast club).
import { SERVICE_IDS, fact, offersOf, offersPath, profileOf } from './cass';

export function serviceRows() {
  return SERVICE_IDS.map((id) => {
    const offers = offersOf(id);
    return {
      id,
      name: String(fact(`cass.directory.services.${id}.name`).value),
      email: fact(`route.${id}.inbox`),
      phone: fact(`cass.directory.services.${id}.phone`),
      offersPath: offersPath(id),
      basePath: fact(`local.svc.${id}.base`).status === 'missing' ? `cass.directory.services.${id}.venue` : `local.svc.${id}.base`,
      breakfast: offers.some((o) => /breakfast/i.test(o)),
      after: offers.some((o) => /after school/i.test(o)),
      manager: profileOf(id),
    };
  });
}
