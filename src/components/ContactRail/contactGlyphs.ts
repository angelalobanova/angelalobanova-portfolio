import { Mail, Phone } from 'lucide-react';
import type { ComponentType } from 'react';

import type { ContactIcon } from '@/types';

import { type IconProps, InstagramIcon, TelegramIcon } from './glyphs';

/**
 * The four glyphs, exported so the résumé's contact block draws the same marks
 * rather than a second set that could drift from these.
 */
export const CONTACT_GLYPHS: Record<ContactIcon, ComponentType<IconProps>> = {
  phone: Phone,
  instagram: InstagramIcon,
  telegram: TelegramIcon,
  email: Mail,
};
