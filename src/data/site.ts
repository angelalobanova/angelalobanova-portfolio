/**
 * Site-wide constants: identity, metadata and outbound links.
 * Copy lives in `data/`, never inline in components.
 */

import type { SocialLink } from '@/types';

export const SITE = {
  name: 'Angela Lobanova',
  role: 'AI Designer',
  title: 'Angela Lobanova — AI Designer',
  description:
    'Portfolio of Angela Lobanova, an AI designer working at the intersection of interface design, machine intelligence and motion.',
  email: 'angelalobanovadesign@gmail.com',
  /** Absolute origin, used for canonical URLs and social cards. */
  url: 'https://angelalobanova.com',
  locale: 'en',
} as const;

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  { label: 'Instagram', href: 'https://www.instagram.com/' },
  { label: 'Email', href: `mailto:${SITE.email}` },
] as const;
