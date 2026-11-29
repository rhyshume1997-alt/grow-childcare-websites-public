// The CASS staff lanyard rail: a thin island around TeamLanyardRail (MIT, DHxWhy, see that file for the credit).
// It is optional. The page keeps a plain contact list outside it, so nobody has to use the rail to reach a manager.
import { TeamLanyardRail, type LanyardMember } from './TeamLanyardRail';
import { track } from '@grow/analytics';

type Props = { items: LanyardMember[]; label: string; caption: string; captionCarousel: string };

export default function StaffLanyard({ items, label, caption, captionCarousel }: Props) {
  return (
    <TeamLanyardRail
      items={items}
      label={label}
      caption={caption}
      captionCarousel={captionCarousel}
      // The first time a badge is turned over is a "disclosure". The property is a service id, never a person.
      onFlippedChange={(index) => { if (index !== null) track('disclosure_opened', { route: items[index]?.id ?? '' }); }}
    />
  );
}
