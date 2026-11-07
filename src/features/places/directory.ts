import type { Place } from '@/types/database';

export const PLACE_GROUPS = ['All', 'Food', 'Study', 'Offices', 'Nearby', 'Services'];
export function placeGroup(p: Pick<Place, 'category' | 'directions_note'>): string {
  if (p.category === 'Nearby' || /outside (?:the )?(?:campus|gate)/i.test(p.directions_note ?? '')) return 'Nearby';
  if (p.category === 'Food') return 'Food';
  if (['Study', 'Labs and centres', 'Departments'].includes(p.category)) return 'Study';
  if (p.category === 'Offices') return 'Offices';
  return 'Services';
}
export function placeMatches(p: Pick<Place, 'name' | 'category' | 'block' | 'floor' | 'room' | 'directions_note'>, query: string): boolean {
  const text = [p.name, p.category, p.block && `block ${p.block} ${p.block} block`, p.floor, p.room, p.directions_note].filter(Boolean).join(' ').toLowerCase();
  const aliases = query.toLowerCase().trim().replace(/double gate/g, 'gate 3').replace(/chai/g, 'tea');
  return aliases.split(/\s+/).filter(Boolean).every(word => word.length <= 2
    ? text.split(/[^a-z0-9]+/).includes(word)
    : text.includes(word));
}
