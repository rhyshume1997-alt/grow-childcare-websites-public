// Meet your team: ONE team photograph and ONE warm line. There are deliberately no names, roles, biographies, social details or per-person
// cards anywhere on Grow: the client does not want them published, and is unsure about photographs. The photograph is of staff who have
// agreed to be in it, adults only, no children. Until every field below is set, a clearly marked placeholder shows. Nothing real is stored here.
export const TEAM_LINE = 'The team behind Grow Childcare is glad to hear from you, whether you are thinking of joining us or would like to work with us.';
export const TEAM_PHOTO = {
  id: 'team-photo',
  subject: 'The Grow Childcare team',
  caption: 'The Grow Childcare team',
  alt: null,          // describe the photograph for people who cannot see it
  src: null,          // for example /photos/team.jpg, a file in apps/grow/public/photos
  approvedBy: null,   // who approved it (every person in it must have agreed)
  showsChildren: false, // must stay false: the client does not want children in website photographs
  brief: 'One group photograph of the staff who have agreed to be in it. Adults only, no children, no names or captions on the photograph.',
};
