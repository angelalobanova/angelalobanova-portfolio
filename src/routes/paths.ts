/**
 * Every route in the app, in one place.
 *
 * Components and data files reference `ROUTES.*` instead of literal strings so
 * a renamed URL is a single edit and a typo is a type error.
 */

export const ROUTES = {
  home: '/',
  about: '/about',
  work: '/work',
  /** The Projects Gallery — the portfolio's permanent index. */
  projects: '/projects',
  /** The interactive one-screen CV. */
  resume: '/resume',
  /**
   * The contacts are the résumé scene's last screen, not a page of their own,
   * so this is a deep link into it: the hash tells `ResumeScene` to jump the
   * scroll to the position where that screen is assembled.
   */
  contacts: '/resume#contacts',
  /** Detail route pattern. Use `projectPath(slug)` to build a concrete URL. */
  project: '/work/:slug',
  notFound: '*',
} as const;

export type AppPath = (typeof ROUTES)[keyof typeof ROUTES];

export function projectPath(slug: string): string {
  return `/work/${slug}`;
}
