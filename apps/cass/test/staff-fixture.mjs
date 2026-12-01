// Fictional staff for the tests of the private staff setting. Real names are never written in this repository.
export const FIXTURE = {
  managers: {
    riverside: { name: 'Alex Example' }, carlibar: { name: 'Blake Example' }, netherlee: { name: 'Casey Example' },
    'st-clares-and-calderwood-lodge': { name: 'Dana Example' }, eaglesham: { name: 'Eli Example' }, giffnock: { name: 'Fran Example', role: 'Service manager' },
  },
  central: [
    { name: 'Pat Director', title: 'Owner and director', does: 'Operational management. Oversees the admin, finance and management teams.', audience: ['cass'] },
    { name: 'Quinn Office', title: 'Office manager', does: 'First point of contact for parents.', email: 'office@example.org', audience: ['cass'], enquiries: true },
    { name: 'Robin People', title: 'HR and Training Manager', email: 'people@example.org', audience: ['grow'] },
  ],
};
