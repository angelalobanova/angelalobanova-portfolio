/**
 * Headline figures shown as floating cards during the intro.
 *
 * Values supplied by Angela on 2026-07-30. Edit them here — the component
 * renders whatever this array contains, in order, and does not care how many
 * entries there are.
 */

import type { StatCard } from '@/types';

export const INTRO_STATS: readonly StatCard[] = [
  { id: 'views', value: '20M+', label: 'Views' },
  { id: 'experience', value: '10+', label: 'Years Experience' },
  { id: 'projects', value: '100+', label: 'Projects' },
  { id: 'role', value: 'AI', label: 'Designer' },
] as const;
