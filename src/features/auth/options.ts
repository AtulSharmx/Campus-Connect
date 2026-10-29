import type { Option } from '@/components/SelectField';

// Taken from the programme names on the SGT University website menu. Edit freely:
// this is the only place the course list lives.
const COURSES = [
  'BCA', 'BBA', 'B.Tech', 'BHM', 'BJMC', 'B.Design', 'LLB', 'B.Ed', 'Data Science', 'Agriculture',
  'Behavioural Sciences', 'MBBS', 'BAMS', 'BDS', 'MD / MS / MDS', 'Ph.D', 'Other',
];

export const courseOptions: Option<string>[] = COURSES.map((c) => ({ value: c, label: c }));

export const yearOptions: Option<number>[] = [1, 2, 3, 4, 5, 6].map((y) => ({
  value: y,
  label: `${y}${['st', 'nd', 'rd'][y - 1] ?? 'th'} year`,
}));
