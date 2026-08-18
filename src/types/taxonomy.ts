/**
 * Taxonomy entities — the dimensions the portfolio can be sliced by.
 *
 * `Category`, `Technology` and `Client` are modelled as **entities, not
 * strings**, because every one of them needs a display label that differs from
 * its identifier, and filter UIs need to enumerate the full set rather than
 * derive it from whatever happens to appear in the project list.
 *
 * Each entity is declared exactly once in `src/data/`, and `Project` holds a
 * reference to that same object. There is no id-to-entity lookup step and no
 * duplicated label anywhere in the codebase.
 */

import type { ImageAsset } from './media';

/**
 * A grouping used by the gallery filter, e.g. "AI Film & Motion".
 *
 * Categories are a flat list by design. If nesting is ever needed, add an
 * optional `parentId` — existing data stays valid.
 */
export interface Category {
  /** Stable identifier. Never change it; change `slug` instead. */
  readonly id: string;
  /** URL segment, for shareable filtered views such as `/work?category=…`. */
  readonly slug: string;
  /** Display label. The single source of truth for this category's name. */
  readonly label: string;
  /** Optional one-line explanation, for a filter tooltip or category header. */
  readonly description?: string;
  /** Display position in filter lists. Lower sorts first. */
  readonly order: number;
}

/** Broad grouping for a tool, so a stack can be displayed in sensible blocks. */
export type TechnologyKind = 'ai' | 'design' | 'motion' | '3d' | 'video' | 'development';

/** A tool or platform used to make the work. */
export interface Technology {
  /** Stable identifier. */
  readonly id: string;
  /** Display label, e.g. `'After Effects'`. */
  readonly label: string;
  readonly kind: TechnologyKind;
  /** Optional URL, if the tool is ever linked from a case study. */
  readonly url?: string;
}

/** The organisation a project was made for. */
export interface Client {
  /** Stable identifier. */
  readonly id: string;
  /** Display name, e.g. `'X5 Retail Group'`. */
  readonly name: string;
  /** URL segment, for a future per-client index. */
  readonly slug: string;
  /** Optional sector, e.g. `'Retail'`. */
  readonly industry?: string;
  readonly websiteUrl?: string;
  /** Optional mark. Kept optional — most layouts will not show logos. */
  readonly logo?: ImageAsset;
}
