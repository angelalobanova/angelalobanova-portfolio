/**
 * Project showcase contract.
 *
 * The showcase is assembled from what is on disk, not from a written manifest:
 * `data/projectMedia.ts` globs the project's folders and this describes the
 * shape that comes out. Only the words — number, year, the written
 * introduction — are authored, because no filesystem can supply those.
 *
 * The card model that used to live here (titles, subtitles, column spans,
 * surfaces) is gone. It could not survive the requirement that adding a file to
 * a folder needs no code change: a hand-authored card per image is exactly the
 * filename list being avoided.
 */

import type { MediaItem } from '@/data/projectMedia';

/**
 * How a tab arranges what it was given.
 *
 * This is the seam that lets every project differ. A tab declares its layout,
 * so one project runs Обзор / Чертежи / Видео and the next Обзор / Фото, with
 * nothing in the component layer aware of which is which.
 *
 * - `overview` — the first item large, the rest as a gallery beneath it.
 * - `gallery`  — justified rows, each flush at the bottom.
 * - `grid3`    — a fixed three-column grid.
 * - `orientation` — portraits three-up, landscapes full width.
 * - `player`   — full-width clips with sound and controls, never autoplayed.
 * - `rows`     — an authored row pattern, e.g. 2 then 3 then 3.
 * - `pair`     — two per row, for a handful of large items.
 * - `editorial` — one long strip on an authored row rhythm. Rows hold one,
 *   two or three pictures and each row is justified, so within a row the wider
 *   picture is wider and nothing is cropped. A hero row is one picture at full
 *   width; a three-up row reads small. That variation is the point.
 *
 * Every one renders per **file kind**, so a folder of clips and a folder of
 * stills both work in any of them.
 */
export type ShowcaseTabLayout =
  | 'overview'
  | 'gallery'
  | 'grid'
  | 'grid3'
  | 'lead-grid'
  | 'orientation'
  | 'player'
  | 'kind-split'
  | 'document'
  | 'rows'
  | 'editorial'
  | 'pair';

/** One pill in the project navigation, and the files it reveals. */
export interface ShowcaseTab {
  readonly id: string;
  /**
   * Free text, by design. The third tab is «Фото» on one project and «Видео»
   * on another; nothing keys off the wording.
   */
  readonly label: string;
  readonly layout: ShowcaseTabLayout;
  /** Discovered files, in filename order. Never empty — an empty tab is no tab. */
  readonly items: readonly MediaItem[];
  /** For `layout: 'rows'`. */
  readonly rowPattern?: readonly number[];
  /** Desktop column count for `grid` and `lead-grid`. */
  readonly columns?: number;
  /** For `lead-grid`: items after the lead that get a row of their own. */
  readonly featureRow?: number;
  /** Columns for that opening block. Defaults to one per item. */
  readonly featureColumns?: number;
  /** For `kind-split`: columns for the video block. */
  readonly videoColumns?: number;
  /**
   * How a picture sits in its cell, for the fixed-box layouts (`grid`).
   *
   * `'cover'` fills the shared cell and crops whatever does not fit — right
   * when the set is one shape and the crop is immaterial. `'contain'` fits each
   * picture whole and letterboxes it, which is the only way to have cells of
   * genuinely identical size *and* nothing cropped when the set's aspect ratios
   * differ. On black the letterboxing is invisible.
   *
   * Defaults to `'cover'`, so every section that has not asked is unaffected.
   */
  readonly cellFit?: 'cover' | 'contain';
  /**
   * For `kind-split`: give every clip the same cell.
   *
   * The cell takes the mean of the clips' own shapes and the frame is fitted
   * inside it, so a set of near-identical verticals reads as one clean grid
   * instead of rows that step up and down by a few pixels. Nothing is cropped.
   */
  readonly uniformVideo?: boolean;
  /**
   * For `grid`: how many trailing items leave the grid and run full width.
   *
   * The grid's cells share one box so they are all the same size; a closing
   * statement image should not be squeezed into that box. It is rendered below
   * at its own proportions instead, like a `lead-grid` lead but at the end.
   */
  readonly tailFull?: number;
  /**
   * For `kind-split`: put the clips above the stills.
   *
   * The default reads photographs first and film after, which suits a gallery
   * with a clip at the end. Inverted, the film leads and the stills sit under
   * it as supporting frames.
   */
  readonly videoFirst?: boolean;
  /**
   * Labelled blocks, for a section whose folder holds folders.
   *
   * Only project 02's «Тануки» has them — see `NESTED_SECTIONS` in
   * `projectMedia.ts`. Every other tab leaves this undefined and renders from
   * `items` exactly as it always has.
   */
  readonly groups?: readonly ShowcaseGroup[];
  /**
   * For `kind-split`: run the clips as ambient wallpaper rather than players.
   *
   * Muted, looping, no controls, and playing only while on screen. For a clip
   * that is part of the composition rather than something to sit and watch —
   * there is nothing to press, and nothing to hear.
   */
  readonly ambientVideo?: boolean;
  /**
   * Clips in this section are players rather than wallpaper.
   *
   * The default everywhere else is `ambient`: muted, looping, no controls,
   * running only while on screen — right for a clip that is part of a
   * composition. A section of Reels is the opposite: they are made to be
   * watched and heard, so each one gets the browser's own controls, starts
   * only when asked, and carries its own sound. Each `<video>` is independent,
   * so playing or muting one leaves the rest alone.
   */
  readonly videoControls?: boolean;
}

/** One labelled block inside a nested section. */
export interface ShowcaseGroup {
  readonly id: string;
  /** The heading shown above the block. */
  readonly label: string;
  readonly items: readonly MediaItem[];
  /**
   * Layout for this block alone, when it wants one of its own.
   *
   * Blocks in a section are not obliged to look alike — a run of photographs
   * and a shelf of presentations are different things. Anything left undefined
   * falls back to the section's own setting, so a block only says what makes it
   * different.
   */
  readonly layout?: ShowcaseTabLayout;
  readonly columns?: number;
  readonly rowPattern?: readonly number[];
}

/** A unit of the written introduction. */
export type ShowcaseBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  /**
   * The line that introduces a list — «В рамках работы я занималась:».
   *
   * Its own kind rather than a paragraph because it belongs to the list, not to
   * the prose: it wants air above it and almost none below, so it reads as a
   * heading for what follows instead of a sentence that happens to end in a
   * colon. Rendered as text, not as an `<h*>`; it labels a list inside a
   * description, and a heading level here would be a false outline.
   */
  | { readonly kind: 'lead-in'; readonly text: string }
  | { readonly kind: 'list'; readonly items: readonly string[] };

/** Everything the overlay renders for one project. */
export interface ProjectShowcase {
  /** Ties this showcase to a `Project`, and to its media folder. */
  readonly projectSlug: string;
  /** Display number, e.g. `'01'`. */
  readonly number: string;
  readonly year: string;
  /** One line under the title — what the project is, in a phrase. */
  readonly tagline: string;
  /**
   * The written introduction, as blocks.
   *
   * Blocks rather than a flat string list because the copy interleaves prose
   * and an itemised list, and a list is not a paragraph: it needs its own
   * markup to be announced as one. Line breaks inside a paragraph are the
   * browser's business — authored ones wrapped a second time in a narrow
   * column and left one- and two-word orphans everywhere.
   */
  readonly body: readonly ShowcaseBlock[];
  /**
   * A wider rhythm between blocks, for a long description.
   *
   * Opt-in per project rather than a change to the default: the short
   * write-ups are three or four paragraphs and read as one block of text at the
   * standard spacing, which is right for them. A description that runs to six
   * paragraphs and a fourteen-item list needs the paragraphs to separate, or it
   * arrives as a wall.
   */
  readonly bodySpacing?: 'roomy';
  /**
   * One outward link, shown under the year.
   *
   * For a project whose work lives somewhere else as well — project 04's Reels
   * are on Instagram — so the panel can point at it without the address being
   * buried in a paragraph. Absent on every project that has nowhere to point.
   */
  readonly link?: {
    readonly label: string;
    readonly url: string;
  };
  /** Only the sections that have files. */
  readonly tabs: readonly ShowcaseTab[];
}
