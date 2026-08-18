import type { AppPath } from '@/routes/paths';

export interface NavLink {
  /** Visible label. */
  readonly label: string;
  /** Internal route. Constrained to known paths so typos fail at build time. */
  readonly to: AppPath;
}

export interface SocialLink {
  readonly label: string;
  readonly href: string;
}

/** A headline figure shown as a floating card during the intro. */
export interface StatCard {
  /** Stable key, also the reveal order. */
  readonly id: string;
  /** Large line, e.g. `'7M+'`. */
  readonly value: string;
  /** Small line beneath it, e.g. `'Views'`. */
  readonly label: string;
}

/**
 * Icon key for a contact button.
 *
 * A key rather than a component, so the data layer stays free of JSX and could
 * be serialised or moved to a CMS. The component maps keys to icons.
 */
export type ContactIcon = 'phone' | 'instagram' | 'telegram' | 'email';

/** A single destination in the contact rail. */
export interface ContactLink {
  /** Stable key, also the reveal order. */
  readonly id: string;
  /** Accessible name. Never rendered as a visible label. */
  readonly label: string;
  /** Absolute URL, `mailto:` or `tel:`. Never built in the component. */
  readonly href: string;
  readonly icon: ContactIcon;
  /** Opens in a new tab, with the matching `rel` applied. */
  readonly external: boolean;
  /**
   * The value as it should be **read**, next to the icon.
   *
   * The header rail is icon-only and ignores this; the résumé's contact screen
   * shows it. Optional so a destination can exist without a visible form.
   */
  readonly display?: string;
  /**
   * Reserved for a QR code — a URL to the image, once there is one.
   *
   * Nothing renders it yet. It is here so the row already has a place to put
   * one, and adding QR codes later is a data change plus one element rather
   * than a re-layout of the block.
   */
  readonly qr?: string | null;
}
