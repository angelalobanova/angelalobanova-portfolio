/**
 * Category registry — the gallery's filter dimension.
 *
 * ⚠️ PLACEHOLDER TAXONOMY. These groupings were inferred from the project list
 * and need Angela's confirmation. Renaming a label here updates every surface
 * that displays it; there is no second copy anywhere.
 */

import type { Category } from '@/types';

export const CATEGORIES = {
  aiFilm: {
    id: 'ai-film',
    slug: 'ai-film',
    label: 'AI Film & Motion',
    description: 'Generative film, animation and motion work.',
    order: 1,
  },
  branding: {
    id: 'branding',
    slug: 'branding',
    label: 'Branding & Identity',
    description: 'Identity systems and brand worlds.',
    order: 2,
  },
  advertising: {
    id: 'advertising',
    slug: 'advertising',
    label: 'Advertising',
    description: 'Campaign and commercial work for brands.',
    order: 3,
  },
  packaging: {
    id: 'packaging',
    slug: 'packaging',
    label: 'Packaging',
    description: 'Physical product and packaging design.',
    order: 4,
  },
  fashion: {
    id: 'fashion',
    slug: 'fashion',
    label: 'Fashion',
    description: 'Fashion imagery, shows and editorial.',
    order: 5,
  },
  socialContent: {
    id: 'social-content',
    slug: 'social-content',
    label: 'Social Content',
    description: 'Short-form and social-first content.',
    order: 6,
  },
} as const satisfies Record<string, Category>;

/**
 * Union of registry keys, derived automatically. Use it to type filter state so
 * an unknown category is a compile error rather than an empty result set.
 */
export type CategoryKey = keyof typeof CATEGORIES;

/**
 * Union of the `id` literals, e.g. `'ai-film' | 'branding' | …`.
 *
 * Derived from the registry, so it can never drift out of sync. Use it to type
 * filter state and route params.
 */
export type CategoryId = (typeof CATEGORIES)[CategoryKey]['id'];

/** All categories in display order. Backs the gallery's filter control. */
export const CATEGORY_LIST: readonly Category[] = [...Object.values(CATEGORIES)].sort(
  (a, b) => a.order - b.order,
);
