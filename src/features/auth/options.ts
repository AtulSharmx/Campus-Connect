// SGT University programmes for the signup form. The only file to edit when the list changes.
//
// Names follow SGT's own "List of programmes" page (sgtuniversity.ac.in/list-of-programmes, read 2 Nov 2026).
// Durations confirmed on SGT pages: B.Tech 4, BCA 3 (Honours 4), BBA 3-4, MBBS 4.5 + 1 internship, B.Pharm 4.
// The rest use the standard Indian duration for that degree (NEP 4-year honours for UG, regulator norms
// for medical/law). `years` is the highest year a student can pick; `internship` adds an "Internship" year.
import type { Option } from '@/components/SelectField';

type Programme = {
  name: string;
  group: string;
  years: number;
  internship?: boolean;
  /** Custom year names, e.g. BAMS uses "Professional" years. */
  labels?: string[];
};

const ENG = 'Engineering and computing';
const MGMT = 'Management and commerce';
const MED = 'Medical, dental and health';
const LAW = 'Law';
const ARTS = 'Design, media and hospitality';
const SCI = 'Sciences, humanities and psychology';
const EDU = 'Education and agriculture';
const PG = 'Postgraduate';
const OTHER = 'Diploma, PhD and other';

export const PROGRAMMES: Programme[] = [
  { name: 'B.Tech', group: ENG, years: 4 },
  { name: 'BCA', group: ENG, years: 4 }, // 3 years, 4th year for Honours
  { name: 'BBA', group: MGMT, years: 4 },
  { name: 'B.Com', group: MGMT, years: 4 },
  { name: 'Integrated BBA-MBA', group: MGMT, years: 5 },
  { name: 'MBBS', group: MED, years: 4, internship: true, labels: ['1st year', '2nd year', '3rd year', 'Final year'] },
  { name: 'BDS', group: MED, years: 4, internship: true },
  { name: 'BAMS', group: MED, years: 3, internship: true, labels: ['1st Professional', '2nd Professional', '3rd Professional'] },
  { name: 'BNYS', group: MED, years: 4, internship: true },
  { name: 'BPT (Physiotherapy)', group: MED, years: 4, internship: true },
  { name: 'B.Sc Nursing', group: MED, years: 4 },
  { name: 'B.Sc Post Basic Nursing', group: MED, years: 2 },
  { name: 'B.Pharm', group: MED, years: 4 },
  { name: 'Diploma in Pharmacy', group: MED, years: 2 },
  { name: 'B.Sc Allied Health Sciences', group: MED, years: 4 },
  { name: 'BASLP (Audiology and Speech)', group: MED, years: 4 },
  { name: 'B.Sc Sports and Exercise Sciences', group: MED, years: 4 },
  { name: 'LLB (Hons.)', group: LAW, years: 3 },
  { name: 'BA LLB (Hons.)', group: LAW, years: 5 },
  { name: 'BBA LLB (Hons.)', group: LAW, years: 5 },
  { name: 'B.Des', group: ARTS, years: 4 },
  { name: 'BA Journalism and Mass Communication', group: ARTS, years: 4 },
  { name: 'BHM (Hotel Management)', group: ARTS, years: 4 },
  { name: 'BA (Hons.)', group: SCI, years: 4 },
  { name: 'B.Sc (Hons.)', group: SCI, years: 4 },
  { name: 'B.Sc Psychology / Cognitive Science', group: SCI, years: 4 },
  { name: 'B.Clin.Psy', group: SCI, years: 4 },
  { name: 'B.Sc (Hons.) Agriculture', group: EDU, years: 4 },
  { name: 'B.Ed', group: EDU, years: 2 },
  { name: 'ITEP (Integrated B.Ed)', group: EDU, years: 4 },
  { name: 'Integrated B.Ed-M.Ed', group: EDU, years: 3 },
  { name: 'M.Tech', group: PG, years: 2 },
  { name: 'MCA', group: PG, years: 2 },
  { name: 'MBA', group: PG, years: 2 },
  { name: 'MD / MS', group: PG, years: 3 },
  { name: 'MDS', group: PG, years: 3 },
  { name: 'M.Sc', group: PG, years: 2 },
  { name: 'M.Sc Nursing', group: PG, years: 2 },
  { name: 'MPT', group: PG, years: 2 },
  { name: 'M.Pharm', group: PG, years: 2 },
  { name: 'MPH', group: PG, years: 2 },
  { name: 'LL.M', group: PG, years: 1 },
  { name: 'MA', group: PG, years: 2 },
  { name: 'M.Des', group: PG, years: 2 },
  { name: 'MHM', group: PG, years: 2 },
  { name: 'M.Ed', group: PG, years: 2 },
  { name: 'M.Clin.Psy / M.Phil Clinical Psychology', group: PG, years: 2 },
  { name: 'PG Diploma', group: OTHER, years: 1 },
  { name: 'Ph.D', group: OTHER, years: 6, labels: ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6'] },
  { name: 'Other', group: OTHER, years: 6 },
];

export const courseOptions: Option<string>[] = PROGRAMMES.map((p) => ({ value: p.name, label: p.name, hint: p.group }));

const ordinal = (n: number) => `${n}${['st', 'nd', 'rd'][n - 1] ?? 'th'} year`;

/** Valid years for a course. Stored as 1..6; the internship is the year after the last academic year. */
export function yearOptionsFor(course: string | null): Option<number>[] {
  const p = PROGRAMMES.find((x) => x.name === course);
  if (!p) return [];
  const years = Array.from({ length: p.years }, (_, i) => ({ value: i + 1, label: p.labels?.[i] ?? ordinal(i + 1) }));
  return p.internship ? [...years, { value: p.years + 1, label: 'Internship' }] : years;
}

/** Label for a saved course and year, e.g. "MBBS, Internship". Falls back to "3rd year". */
export function yearLabel(course: string, year: number): string {
  return yearOptionsFor(course).find((o) => o.value === year)?.label ?? ordinal(year);
}

export const roleLabel = { student: 'Student', club_head: 'Club head', admin: 'Team' } as const;
