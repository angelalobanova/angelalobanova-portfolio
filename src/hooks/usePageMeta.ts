import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { SITE } from '@/data/meta';

/**
 * Writes one page's title, description, share tags and canonical URL.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS DOM WRITES AND NOT A HELMET LIBRARY
 * ---------------------------------------------------------------------------
 * The site is a client-rendered SPA with five routes and no server. A head
 * manager would add a dependency, a provider and a render pass to do what four
 * `setAttribute` calls do here — and it would not solve the real limitation,
 * which is that a crawler that does not execute JavaScript sees `index.html`
 * whatever we use. That limitation is worth stating plainly:
 *
 * ⚠️ **Google renders JavaScript and will see these tags. Most social-preview
 * crawlers — Telegram, WhatsApp, Slack, iMessage — do not.** They read the
 * static `index.html`, so every link shared from this site previews as the home
 * page. Fixing that properly needs prerendering or SSR at build time, which is
 * a change of hosting model rather than a change of code.
 *
 * ---------------------------------------------------------------------------
 * WHY EVERY TAG IS WRITTEN ON EVERY ROUTE
 * ---------------------------------------------------------------------------
 * There is no cleanup and no restore, deliberately. Each page sets the full
 * set, so nothing can leak from the page before it — which is the failure mode
 * of the alternative, where a project's description outlives the project
 * because the next page happened not to define one.
 *
 * Tags are created if they are missing and reused if they exist, so the ones
 * already in `index.html` are updated in place rather than duplicated.
 */
export interface UsePageMetaOptions {
  readonly title: string;
  readonly description: string;
  /** Root-relative path or absolute URL. Made absolute before it is written. */
  readonly image?: string;
}

/** Finds a meta tag by attribute, or creates it. */
function metaTag(attribute: 'name' | 'property', key: string): HTMLMetaElement {
  const existing = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (existing) return existing;

  const created = document.createElement('meta');
  created.setAttribute(attribute, key);
  document.head.append(created);
  return created;
}

function canonicalTag(): HTMLLinkElement {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (existing) return existing;

  const created = document.createElement('link');
  created.rel = 'canonical';
  document.head.append(created);
  return created;
}

export function usePageMeta({ title, description, image }: UsePageMetaOptions): void {
  const location = useLocation();

  useEffect(() => {
    const { origin } = window.location;
    // The path without the hash or any query: `/resume#contacts` and `/resume`
    // are one page, and two canonical URLs for it would be a duplicate.
    const url = `${origin}${location.pathname}`;
    const shareImage = new URL(image ?? SITE.image, origin).href;

    document.title = title;
    metaTag('name', 'description').content = description;

    metaTag('property', 'og:type').content = 'website';
    metaTag('property', 'og:site_name').content = SITE.name;
    metaTag('property', 'og:locale').content = SITE.locale;
    metaTag('property', 'og:title').content = title;
    metaTag('property', 'og:description').content = description;
    metaTag('property', 'og:image').content = shareImage;
    metaTag('property', 'og:url').content = url;

    metaTag('name', 'twitter:card').content = 'summary_large_image';
    metaTag('name', 'twitter:title').content = title;
    metaTag('name', 'twitter:description').content = description;
    metaTag('name', 'twitter:image').content = shareImage;

    canonicalTag().href = url;
  }, [title, description, image, location.pathname]);
}
