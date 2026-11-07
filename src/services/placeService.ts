import type Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';

import { unwrap } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Place } from '@/types/database';

// The student directory shows published places; the admin service still includes hidden entries.
export async function loadPlaces(): Promise<Place[]> {
  return supabase.from('places').select('*').eq('is_published', true).order('category').order('name').then(unwrap);
}

export async function loadPlace(id: string): Promise<Place | null> {
  return supabase.from('places').select('*').eq('id', id).eq('is_published', true).maybeSingle().then(unwrap);
}

type IconName = ComponentProps<typeof Feather>['name'];

const ICONS: [RegExp, IconName][] = [
  [/librar/i, 'book-open'],
  [/admin|office|account|fee/i, 'briefcase'],
  [/canteen|cafe|food|mess/i, 'coffee'],
  [/hostel|resid/i, 'home'],
  [/lab/i, 'cpu'],
  [/medical|hospital|health/i, 'plus-square'],
  [/sport|gym|ground/i, 'activity'],
  [/audit|hall|seminar/i, 'mic'],
];

export function placeIcon(category: string): IconName {
  return ICONS.find(([re]) => re.test(category))?.[1] ?? 'map-pin';
}

/** "Block C, 2nd floor, Room 204" from whatever parts are known. */
export function placeAddress(p: Pick<Place, 'block' | 'floor' | 'room'>): string {
  const block = p.block && (/\bblock\b/i.test(p.block) ? p.block : `Block ${p.block}`);
  return [block, p.floor, p.room && `Room ${p.room}`].filter(Boolean).join(', ');
}
