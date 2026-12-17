import type { CategoryRow } from '../mockServer/db';
import { mkId } from './ids';

export const categories: CategoryRow[] = [
  { id: mkId('c1', 1), name: 'Historical', slug: 'historical' },
  { id: mkId('c1', 2), name: 'Nature', slug: 'nature' },
  { id: mkId('c1', 3), name: 'Religious', slug: 'religious' },
  { id: mkId('c1', 4), name: 'Cultural', slug: 'cultural' },
  { id: mkId('c1', 5), name: 'Lakes', slug: 'lakes' },
  { id: mkId('c1', 6), name: 'National parks', slug: 'national-parks' },
  { id: mkId('c1', 7), name: 'Adventure', slug: 'adventure' },
];
export const CAT = {
  historical: mkId('c1', 1),
  nature: mkId('c1', 2),
  religious: mkId('c1', 3),
  cultural: mkId('c1', 4),
  lakes: mkId('c1', 5),
  parks: mkId('c1', 6),
  adventure: mkId('c1', 7),
};
