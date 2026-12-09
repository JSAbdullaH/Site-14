import { t } from "@/i18n";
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
  { title: t("landing.stamps.s1.title"), sub: t("landing.stamps.s1.sub"), label: t("landing.stamps.s1.label"), note: t("landing.stamps.s1.note"), color: '#B93A07', alt: t("landing.stamps.s1.alt"), cols: 26, size: 7, cells: toCells(live, pal, 26) },
  { title: t("landing.stamps.s2.title"), sub: t("landing.stamps.s2.sub"), label: t("landing.stamps.s2.label"), note: t("landing.stamps.s2.note"), color: '#15607A', alt: t("landing.stamps.s2.alt"), cols: 14, size: 9, cells: toCells(phone, pal, 14) },
  { title: 'SHA-256', sub: t("landing.stamps.s3.sub"), label: t("landing.stamps.s3.label"), note: t("landing.stamps.s3.note"), color: '#2F7D4F', alt: t("landing.stamps.s3.alt"), cols: 16, size: 9, cells: toCells(report, pal, 16) }
];

export const steps = [
  { n: '01', title: t("landing.steps.s1.title"), body: t("landing.steps.s1.body") },
  { n: '02', title: t("landing.steps.s2.title"), body: t("landing.steps.s2.body") },
  { n: '03', title: t("landing.steps.s3.title"), body: t("landing.steps.s3.body") },
  { n: '04', title: t("landing.steps.s4.title"), body: t("landing.steps.s4.body") },
  { n: '05', title: t("landing.steps.s5.title"), body: t("landing.steps.s5.body") }
];

// The product tour. Screenshots are real pages of the dashboard, in public/features/.
const shot = (n: number, title1: string, img: string, tint: string, dot: string) => ({
  label: t(`landing.features.f${n}.label`),
  eyebrow: t(`landing.features.f${n}.eyebrow`),
  title: [title1, t(`landing.features.f${n}.title2`)],
  lead: t(`landing.features.f${n}.lead`),
  body: t(`landing.features.f${n}.body`),
  chip: t(`landing.features.f${n}.chip`),
  alt: t(`landing.features.f${n}.alt`),
  img,
  tint,
  dot,
});

export const features = [
  shot(1, t("landing.features.everyWorker"), '/features/map.jpg', 'linear-gradient(160deg, #F2B38F 0%, #DB4406 55%, #8A2A04 100%)', '#2F7D4F'),
  shot(2, t("landing.features.f2.title1"), '/features/history.jpg', 'linear-gradient(180deg, #CFE8D8 0%, #7DBB94 50%, #2F7D4F 100%)', '#DB4406'),
  shot(3, t("landing.features.f3.title1"), '/features/reports.jpg', 'linear-gradient(160deg, #E0F0F5 0%, #7FB4C6 50%, #15607A 100%)', '#2F7D4F'),
  shot(4, t("landing.features.everyWorker"), '/features/tasks.jpg', 'linear-gradient(160deg, #F7EBC8 0%, #E2B44A 50%, #9A6B00 100%)', '#9A6B00'),
];

export const team = [
  { id: 'laila', first: 'LAILA', name: 'Laila Khalid', role: t("landing.team.r1"), color: '#B93A07', github: 'https://github.com/laila-khalid', linkedin: 'https://www.linkedin.com/in/laila-khalid-digital/' },
  { id: 'abdullah', first: 'ABDULLAH', name: 'Abdullah Alzara', role: t("landing.team.r2"), color: '#15607A', github: 'https://github.com/JSAbdullaH', linkedin: 'https://www.linkedin.com/in/abdullah-alzara/' },
  { id: 'saad', first: 'SAAD', name: 'Saad Alatar', role: t("landing.team.r3"), color: '#2F7D4F', github: 'https://github.com/SaadTAr', linkedin: '' },
  { id: 'faisal', first: 'FAISAL', name: 'Faisal Alshahrani', role: t("landing.team.r4"), color: '#252525', github: 'https://github.com/call-me-prof', linkedin: 'https://www.linkedin.com/in/faisal-alshahranii/' }
];

export const faq = [
  { q: t("landing.faq.q1"), a: t("landing.faq.a1") },
  { q: t("landing.faq.q2"), a: t("landing.faq.a2") },
  { q: t("landing.faq.q3"), a: t("landing.faq.a3") },
  { q: t("landing.faq.q4"), a: t("landing.faq.a4") },
  { q: t("landing.faq.q5"), a: t("landing.faq.a5") },
  { q: t("landing.faq.q6"), a: t("landing.faq.a6") },
  { q: t("landing.faq.q7"), a: t("landing.faq.a7") },
  { q: t("landing.faq.q8"), a: t("landing.faq.a8") }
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

