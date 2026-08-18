import { ROUTES } from '@/routes/paths';
import type { NavLink } from '@/types';

/**
 * Primary navigation, in display order.
 *
 * `Контакты` is a deep link into the résumé's last screen rather than a page of
 * its own — see `ROUTES.contacts`.
 */
export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Проекты', to: ROUTES.projects },
  { label: 'Резюме', to: ROUTES.resume },
  { label: 'Контакты', to: ROUTES.contacts },
] as const;
