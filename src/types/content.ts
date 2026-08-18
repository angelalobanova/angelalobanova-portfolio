/**
 * Shared content foundation.
 *
 * `Project` extends `ContentEntry`. A future `BlogPost` or standalone case
 * study extends the same base, so publishing state, SEO metadata and slug
 * handling are implemented once and behave identically everywhere.
 *
 * Nothing in this file is portfolio-specific on purpose.
 */

import type { ImageAsset, VideoAsset } from './media';

/**
 * Publishing state. Anything other than `'published'` is excluded from public
 * listings by the data-layer selectors — never by a component.
 */
export type ContentStatus = 'draft' | 'published' | 'archived';

/** Per-entry overrides for document head tags. */
export interface Seo {
  /** Overrides the entry's own title in `<title>` when present. */
  readonly title?: string;
  readonly description?: string;
  /** Social share image. Should be at least 1200×630. */
  readonly image?: ImageAsset;
  /** Set when content lives canonically at another URL. */
  readonly canonicalUrl?: string;
}

/** Fields common to every addressable piece of content on the site. */
export interface ContentEntry {
  /**
   * Stable, permanent identifier. Used as a React key and as the analytics
   * handle. Unlike `slug`, this must never change once published.
   */
  readonly id: string;
  /** URL segment. May be changed for SEO; add a redirect when you do. */
  readonly slug: string;
  readonly title: string;
  readonly status: ContentStatus;
  /** ISO 8601 date. Drives ordering for time-based content such as a blog. */
  readonly publishedAt?: string;
  readonly seo?: Seo;
}

/**
 * Long-form case-study body, as a block sequence.
 *
 * Reserved for future use and currently unpopulated — its purpose is to give
 * rich case studies a home **without a later change to `Project`**. Blocks are
 * discriminated by `type` so a renderer can exhaustively switch over them.
 */
export type CaseStudyBlock =
  | { readonly type: 'heading'; readonly text: string }
  | { readonly type: 'paragraph'; readonly text: string }
  | { readonly type: 'quote'; readonly text: string; readonly attribution?: string }
  | { readonly type: 'image'; readonly image: ImageAsset; readonly caption?: string }
  | { readonly type: 'video'; readonly video: VideoAsset; readonly caption?: string }
  | { readonly type: 'list'; readonly items: readonly string[] };
