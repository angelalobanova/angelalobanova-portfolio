/**
 * The project model — the centre of the portfolio's data layer.
 *
 * Every surface that shows project content (Portfolio Gallery, Fullscreen
 * Project Viewer, Home, About) reads from this shape. No component may hold
 * project copy, media paths or colours of its own.
 */

import type { CaseStudyBlock, ContentEntry } from './content';
import type { GalleryItem, ImageAsset, VideoAsset } from './media';
import type { Category, Client, Technology } from './taxonomy';

/**
 * A hex colour, e.g. `'#E4572E'`.
 *
 * The template literal type catches a missing `#` at compile time. Note it
 * cannot validate the digits — that is a lint-level concern, not a type one.
 */
export type HexColor = `#${string}`;

/**
 * A notable outcome for a project: an award, a placement, a headline figure.
 *
 * Deliberately generic (`label` + optional `value`) so it covers both
 * "Awwwards — Site of the Day" and "Reach · 4.2M" without two competing types.
 */
export interface Achievement {
  /** Stable key, unique within its project. */
  readonly id: string;
  /** What the achievement is, e.g. `'Awwwards Honourable Mention'`. */
  readonly label: string;
  /** Optional figure or qualifier, e.g. `'2025'` or `'4.2M'`. */
  readonly value?: string;
  /** Optional sentence of context. */
  readonly description?: string;
}

/**
 * A single portfolio project.
 *
 * Inherits `id`, `slug`, `title`, `status`, `publishedAt` and `seo` from
 * {@link ContentEntry}.
 */
export interface Project extends ContentEntry {
  /** Secondary line shown under the title. Keep it short. */
  readonly subtitle: string;

  /** Resolved category entity — not an id. See `types/taxonomy.ts`. */
  readonly category: Category;
  /** Resolved client entity — not an id. */
  readonly client: Client;
  /**
   * Canonical year of the work, as a number so it can be sorted and filtered.
   * Multi-year engagements should carry the year they shipped.
   */
  readonly year: number;

  /** Angela's contribution, e.g. `'Art Direction, AI Motion'`. */
  readonly role: string;

  /** Promoted on the Home page. */
  readonly featured: boolean;
  /**
   * Manual display position, lower first. Assigned automatically from array
   * order by `defineProjects()` — do not set it by hand.
   */
  readonly order: number;

  /** Primary still. Used by the gallery card and as the viewer's first frame. */
  readonly heroImage: ImageAsset;
  /**
   * Optional moving hero. When present, surfaces should prefer it over
   * `heroImage` and fall back to the still on reduced-motion or slow networks.
   */
  readonly heroVideo?: VideoAsset;

  /** Per-project accent, used sparingly against the black background. */
  readonly accentColor: HexColor;

  /** One or two sentences for cards and listings. */
  readonly shortDescription: string;
  /**
   * Editorial description as authored lines.
   *
   * Separate from `shortDescription` because the break points are a design
   * decision, not a wrapping accident — the carousel sets each line on its own
   * row exactly as written.
   */
  readonly descriptionLines?: readonly string[];
  /**
   * Name shown on the large preview card only, when it differs from `title`.
   *
   * The preview is a poster and the opened project is a record; a poster can
   * carry an abbreviation the record should not. Defaults to `title`, so a
   * project that has no reason to differ has nothing to set.
   */
  readonly previewTitle?: string;
  /** Fuller introduction shown at the top of the Fullscreen Project Viewer. */
  readonly longDescription: string;

  /** Tools used. Resolved entities, ordered as they should be displayed. */
  readonly technologies: readonly Technology[];
  /** Ordered media. May contain both images and video — see `GalleryItem`. */
  readonly gallery: readonly GalleryItem[];
  /** Awards, placements and headline figures. May be empty. */
  readonly achievements: readonly Achievement[];

  /**
   * Free-form search terms that are not already covered by the fields above,
   * e.g. a campaign name or an alternate spelling.
   */
  readonly keywords?: readonly string[];
  /** Optional external link, e.g. a live site or a festival page. */
  readonly externalUrl?: string;
  /**
   * Reserved for long-form case-study content. Unpopulated today; present so
   * case studies can be added without altering this interface.
   */
  readonly caseStudy?: readonly CaseStudyBlock[];
}

/**
 * Authoring shape for `defineProjects()`.
 *
 * `order` is omitted because the factory derives it from array position, which
 * removes a whole class of duplicate- and skipped-number bugs.
 */
export type ProjectInput = Omit<Project, 'order'>;

/** Sort options offered by the data layer's selectors. */
export type ProjectSortKey = 'order' | 'year-desc' | 'year-asc' | 'title';
