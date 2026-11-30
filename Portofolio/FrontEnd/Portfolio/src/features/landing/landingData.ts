export const accent = '#FF6A2B';
const toCells = (rows: string[], pal: Record<string, string>, cols: number) => {
  const out: { bg: string }[] = [];
  rows.forEach((r) => {
    const line = r.padEnd(cols, '.');
    for (let i = 0; i < cols; i++) out.push({ bg: pal[line[i]] || 'transparent' });
  });
  return out;
};
const live = [
  '..######################..',
  '.#......................#.',
  '#...rr..................#.',
  '#..rrrr........######...#.',
  '#...rr........#......#..#.',
  '#....r........#..rr..#..#.',
  '#.............#..rr..#..#.',
  '#.....#######..######...#.',
  '#.....#.....#...........#.',
  '#.....#..rr.#.......rr..#.',
  '#.....#..rr.#......rrrr.#.',
  '#.....#######.......rr..#.',
  '#....................r..#.',
  '.#......................#.',
  '..######################..'
];
const phone = [
  '..##########..',
  '.############.',
  '.##oo####oo##.',
  '.##oooooooo##.',
  '###oooooooo##.',
  '###oooooooo###',
  '.##ooorrooo###',
  '.##oorrrroo###',
  '.##oorrrroo##.',
  '.##ooorrooo##.',
  '.##oooorooo##.',
  '.##oooooooo##.',
  '.##oooooooo##.',
  '.##oooooooo##.',
  '.##oooooooo##.',
  '.##oooooooo##.',
  '.##oooooooo##.',
  '.##ooo##ooo##.',
  '.############.',
  '..##########..'
];
const report = [
  '############....',
  '#pppppppppp##...',
  '#pppppppppp#p#..',
  '#pppppppppp####.',
  '#ppppppppppppp#.',
  '#pp########ppp#.',
  '#ppppppppppppp#.',
  '#pp##########p#.',
  '#ppppppppppppp#.',
  '#pp#########pp#.',
  '#ppppppppppppp#.',
  '#pp#######pppp#.',
  '#pppppppppgggg#.',
  '#ppppppppgggggg.',
  '#pppppppgggggwgg',
  '#pppppppggwgwggg',
  '#pppppppgggwgggg',
  '#ppppppppgggggg.',
  '##########gggg..'
];
const pal: Record<string, string> = { '#': '#252525', 'o': '#D4D2CF', 'r': '#DB4406', 'w': '#FFFFFF', 'p': '#F7F7F4', 'g': '#2F7D4F' };
export const stamps = [
  { title: 'EVERY 5 SEC', sub: 'Location on the map', label: 'LIVE', note: 'Zones and alerts in real time', color: '#B93A07', alt: 'Pixel site map with zones and workers', cols: 26, size: 7, cells: toCells(live, pal, 26) },
  { title: '1 SCAN', sub: 'To connect a device', label: 'DEVICES', note: 'Download the app and scan', color: '#15607A', alt: 'Pixel iPhone showing a location pin', cols: 14, size: 9, cells: toCells(phone, pal, 14) },
  { title: 'SHA-256', sub: 'On every report', label: 'REPORTS', note: 'Check any PDF in seconds', color: '#2F7D4F', alt: 'Pixel report with a verified seal', cols: 16, size: 9, cells: toCells(report, pal, 16) }
];

export const steps = [
  { n: '01', title: 'Draw your site', body: 'Outline the site on the map, then add the zones.' },
  { n: '02', title: 'Add your crew', body: 'Import workers from a CSV and give each one a site.' },
  { n: '03', title: 'Get the app', body: 'Each worker downloads the SITE14 app and joins their site.' },
  { n: '04', title: 'Watch it run', body: 'The live map, alerts and tasks fill in on their own from there.' },
  { n: '05', title: 'Generate reports', body: 'Issue daily, weekly or monthly reports that anyone can verify.' }
];

export const tasks = [
  { title: 'Fix rebar, level 6 slab', who: 'Faisal Al-Harbi', status: 'Done', bg: '#E8F3EC', fg: '#2F7D4F' },
  { title: 'Lift formwork panels', who: 'Yousef Kamal', status: 'In progress', bg: '#E3EEF3', fg: '#15607A' },
  { title: 'Shutter stair core', who: 'Omar Khalid', status: 'In progress', bg: '#E3EEF3', fg: '#15607A' },
  { title: 'Clear laydown yard', who: 'Majed Saleh', status: 'To do', bg: '#EFEEEC', fg: '#4A4843' }
];

export const team = [
  { first: 'LAILA', name: 'Laila Khalid', role: 'PM · FRONTEND', color: '#B93A07' },
  { first: 'ABDULLAH', name: 'Abdullah Alzara', role: 'IOS · DEVOPS', color: '#15607A' },
  { first: 'SAAD', name: 'Saad Alatar', role: 'BACKEND', color: '#2F7D4F' },
  { first: 'FAISAL', name: 'Faisal Alshahrani', role: 'DATABASE · QA', color: '#252525' }
];

export const faq = [
  { q: 'Which devices work with SITE14?', a: 'Right now, the SITE14 iPhone app, tablets and desktop computers. More devices are on the way.' },
  { q: 'Do workers need to install an app?', a: 'On a phone, yes: workers use the SITE14 app. On a tablet or a desktop there is nothing to install. They scan the QR code you show them, or type the pairing code, and it starts sending its location from the browser.' },
  { q: 'How often is location updated?', a: 'Every 5 seconds while the device is on site, so the live map and zone times stay current.' },
  { q: 'What triggers an alert?', a: 'Leaving the zone they are working in. The worker turns red on the live map and an alert stays open until someone acknowledges it.' },
  { q: 'How do I know a report has not been edited?', a: 'Every PDF carries a SHA-256 fingerprint. Drop the file back into SITE14 and it tells you whether it matches the report that was issued, and when.' },
  { q: 'Can I import my existing worker list?', a: 'Yes. Download the CSV template, fill it in and upload it. Each row becomes a worker you can give a device and a site.' },
  { q: 'Who on my team can sign in?', a: 'Invite people by email as a company admin or a site manager. Each person has their own account, and you can deactivate it at any time.' },
  { q: 'What if a device goes offline?', a: 'It shows as Offline in your device list with the time it was last seen, and its battery level is reported while it is connected.' }
];

export const dissolve: { bg: string }[] = [];
const rows = 5, cols = 48;
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const n = ((r * cols + c) * 9301 + 49297) % 233280 / 233280;
    const p = (r + 1) / (rows + 1);
    dissolve.push({ bg: n < p ? 'var(--l-alt)' : (n < p + 0.12 ? 'var(--l-alt2)' : 'transparent') });
  }
}

