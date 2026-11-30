// Which page is served at which address, per version. The words of every shared page are the same on every version; the
// Designed version keeps its own home page and Our services page, and Plain and Mix share theirs.
import About from './About.astro';
import Careers from './Careers.astro';
import Contact from './Contact.astro';
import EnquirySimulated from './EnquirySimulated.astro';
import Partnerships from './Partnerships.astro';
import Privacy from './Privacy.astro';
import Staff from './Staff.astro';
import Team from './Team.astro';
import Training from './Training.astro';
import OurServicesDesigned from './OurServicesDesigned.astro';
import OurServicesPlain from './OurServicesPlain.astro';
const SHARED = { about: About, careers: Careers, contact: Contact, 'enquiry-simulated': EnquirySimulated, partnerships: Partnerships, privacy: Privacy, staff: Staff, team: Team, training: Training };
export const PAGE_SLUGS = [...Object.keys(SHARED), 'our-services'];
export const VIEWS = {
  designed: { ...SHARED, 'our-services': OurServicesDesigned },
  plain: { ...SHARED, 'our-services': OurServicesPlain },
  mix: { ...SHARED, 'our-services': OurServicesPlain },
};
