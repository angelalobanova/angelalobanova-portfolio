/**
 * Contact destinations for the showcase's vertical rail.
 *
 * All four destinations are Angela's own. `display` is the value as it should
 * be read; `href` is the machine form — `tel:` unpunctuated, so a dialler
 * accepts it, and the profile URLs absolute. The two are deliberately separate:
 * the readable number and the dialable one are not the same string.
 */

import type { ContactLink } from '@/types';

import { SITE } from './site';

export const CONTACT_LINKS: readonly ContactLink[] = [
  {
    id: 'phone',
    label: 'Phone',
    // Unpunctuated for the dialler; the readable form is `display`.
    href: 'tel:+79969734364',
    icon: 'phone',
    external: false,
    display: '+7 996 973-43-64',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    href: 'https://t.me/angelauvarova',
    icon: 'telegram',
    external: true,
    display: '@angelauvarova',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/angelalobanova/',
    icon: 'instagram',
    external: true,
    display: '@angelalobanova',
  },
  {
    id: 'email',
    label: 'E-mail',
    href: `mailto:${SITE.email}`,
    icon: 'email',
    external: false,
    display: SITE.email,
  },
] as const;
