import gsap from 'gsap';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { MediaItem } from '@/data/projectMedia';
import { SHOWCASE_MOTION } from '@/data/showcase';
import { useCompactViewport } from '@/hooks';
import { cn } from '@/utils';

import { DocumentCover } from './DocumentCover';
import { DocumentView } from './DocumentView';
import { VideoTile } from './VideoTile';

/** Mirrors `ShowcaseTabLayout` minus `overview`, which is its own component. */
export type GalleryLayout =
  | 'gallery'
  | 'pair'
  | 'rows'
  | 'grid3'
  | 'grid'
  | 'lead-grid'
  | 'orientation'
  | 'player'
  | 'kind-split'
  | 'editorial'
  | 'document';

export interface MediaGalleryProps {
  readonly items: readonly MediaItem[];
  /** Changes when the tab does — the cue to replay the entrance. */
  readonly transitionKey: string;
  /** Opens an item full size. Omitted for video, which plays in place. */
  readonly onOpen?: (item: MediaItem) => void;
  /**
   * `gallery` fills each row edge to edge with a shared baseline.
   * `pair` is a plain two-column split, for a handful of large items.
   * `rows` follows `rowPattern` exactly.
   * `grid3` is a fixed three-column grid.
   * `orientation` splits by shape: portraits three-up, landscapes full width.
   * `player` gives each clip a full-width row with sound and controls.
   * `document` shows a PDF in the browser's own viewer.
   * `kind-split` puts the stills in a `columns` grid and the clips below in a
   * `videoColumns` grid, each clip a real player.
   * `grid` is an N-column grid; `lead-grid` puts the first item full width
   * above one. Both take their column count from `columns`.
   */
  readonly layout?: GalleryLayout;
  /** Desktop column count for `grid` and `lead-grid`. Defaults to 3. */
  readonly columns?: number;
  /**
   * How many items at the front get their own block, ahead of the main grid.
   * Works with `grid` and `lead-grid`; for `lead-grid` the count starts after
   * the lead. The remainder follows in the `columns` grid.
   */
  readonly featureRow?: number;
  /** Columns for that opening block. Defaults to one per item. */
  readonly featureColumns?: number;
  /** For `kind-split`: columns for the video block below the stills. */
  readonly videoColumns?: number;
  /**
   * How many items go in each row, for `layout="rows"`. `[2, 3, 3]` gives a
   * row of halves then two rows of thirds. Anything past the pattern falls
   * back to the last row size.
   */
  readonly rowPattern?: readonly number[];
  /** How pictures sit in fixed-size cells. See `ShowcaseTab['cellFit']`. */
  readonly cellFit?: 'cover' | 'contain';
  /** Clips share one aspect box. See `ShowcaseTab['uniformVideo']`. */
  readonly uniformVideo?: boolean;
  /** Trailing items that run full width. See `ShowcaseTab['tailFull']`. */
  readonly tailFull?: number;
  /** Clips lead, stills follow. See `ShowcaseTab['videoFirst']`. */
  readonly videoFirst?: boolean;
  /** Clips run as silent wallpaper. See `ShowcaseTab['ambientVideo']`. */
  readonly ambientVideo?: boolean;
  /** Clips get the browser's own controls. See `ShowcaseTab['videoControls']`. */
  readonly videoControls?: boolean;
}

/**
 * Target row height, before justification. Rows end up near this, not on it —
 * the point of a justified layout is that the width is exact and the height
 * gives a little.
 */
const ROW_HEIGHT = 240;

/**
 * Default row rhythm for `editorial`.
 *
 * Deliberately irregular: no two neighbouring rows hold the same number of
 * pictures, and the full-width singles fall at uneven intervals, so the strip
 * reads as placed rather than clocked.
 */
const EDITORIAL_RHYTHM: readonly number[] = [1, 2, 3, 2, 1, 3, 2, 2, 3, 1, 2, 3];
/** Aspect assumed until a file reports its real one. */
const DEFAULT_ASPECT = 1.5;

/**
 * Most pictures a row may hold below the mobile breakpoint.
 *
 * The authored patterns run up to four across — right for a 900px panel, and on
 * a 320px one it is a 70px thumbnail with a 10px gutter, which is smaller than
 * the contact sheet it was made from. Two is the largest count that still gives
 * each picture ~150px, which is where a photograph starts being a photograph
 * rather than a swatch.
 *
 * The authored *order* is untouched: rows are only re-chunked, never re-sorted,
 * so a row of four becomes two rows of two in the same sequence. Rows already
 * at one or two are left exactly as written.
 */
const COMPACT_ROW_MAX = 2;

/**
 * Re-chunks an authored row pattern for a narrow panel.
 *
 * Returns the pattern unchanged when nothing exceeds the cap, so the common case
 * costs nothing and the desktop path never allocates.
 */
function compactRows<T>(rows: readonly T[][]): T[][] {
  return rows.flatMap((row) => {
    if (row.length <= COMPACT_ROW_MAX) return [row];
    const split: T[][] = [];
    for (let at = 0; at < row.length; at += COMPACT_ROW_MAX) {
      split.push(row.slice(at, at + COMPACT_ROW_MAX));
    }
    return split;
  });
}

/**
 * A gallery of whatever the folder contained.
 *
 * ---------------------------------------------------------------------------
 * HOW ROWS END UP FLUSH WITHOUT CROPPING
 * ---------------------------------------------------------------------------
 * The requirement is a clean bottom edge on every row, every image at its own
 * proportions, nothing cropped. Those three together rule out most layouts: a
 * grid needs a fixed row height and `object-fit`, which crops or letterboxes,
 * and CSS columns leave a ragged bottom by construction.
 *
 * What works is the flexbox justification trick. Give each tile
 *
 *     flex-basis: aspect × ROW_HEIGHT     flex-grow: aspect     aspect-ratio: aspect
 *
 * and both the basis and the growth scale with the aspect ratio, so within any
 * row the widths come out proportional to the aspects. `aspect-ratio` then
 * makes every height in that row `width ÷ aspect` — the *same number* for all
 * of them. Rows fill the width exactly, bottoms line up, and no picture is
 * touched.
 *
 * It needs the real aspect ratios, and the bundler reports URLs rather than
 * dimensions, so they are measured as each file loads. Until then a tile sits
 * at a neutral 3:2 and re-flows once — which is why `loading="lazy"` is kept:
 * a tile measures itself when it is nearly in view, not all at once.
 *
 * The trailing spacers stop the final row stretching: without them a row
 * holding one picture grows it to the full width, three times the size of
 * everything above it.
 */
export function MediaGallery({
  items,
  transitionKey,
  onOpen,
  layout = 'gallery',
  columns,
  featureRow = 0,
  featureColumns,
  videoColumns = 2,
  rowPattern,
  cellFit,
  uniformVideo,
  tailFull,
  videoFirst,
  ambientVideo,
  videoControls,
}: MediaGalleryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [aspects, setAspects] = useState<Readonly<Record<string, number>>>({});
  // Only the row-based layouts read this — see `COMPACT_ROW_MAX`.
  const compact = useCompactViewport();

  const recordAspect = useCallback((src: string, width: number, height: number) => {
    if (width <= 0 || height <= 0) return;
    setAspects((current) =>
      // Guarded, so a re-render cannot loop: the same measurement twice is a
      // no-op rather than a new object.
      current[src] === undefined ? { ...current, [src]: width / height } : current,
    );
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    tweenRef.current?.kill();
    tweenRef.current = gsap.fromTo(
      root.children,
      { opacity: 0, y: SHOWCASE_MOTION.tabSlidePx },
      {
        opacity: 1,
        y: 0,
        duration: SHOWCASE_MOTION.tabDurationSeconds,
        ease: 'power3.out',
        stagger: 0.045,
        clearProps: 'willChange',
      },
    );

    return () => {
      tweenRef.current?.kill();
    };
  }, [transitionKey]);

  // A section held open while it waits for files. Quiet on purpose — the brief
  // for the whole panel is that chrome never competes with the work.
  // An empty folder produces no tab, so there is nothing to render here.
  if (items.length === 0) return null;

  const shell = cn(
    'group block overflow-hidden rounded-[1.125rem]',
    'border border-white/[0.07] bg-white/[0.025]',
    'shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9)]',
    'transition-[transform,border-color,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
    'hover:-translate-y-1 hover:border-white/[0.16] hover:bg-white/[0.05]',
  );

  /**
   * `contain` shows the whole frame — for drawings, where a crop destroys the
   * document. `cover` fills the card and crops instead, centred — for
   * photography, where a letterboxed thumbnail reads as a broken image.
   * `natural` lets the item set its own height, for full-width rows.
   */
  const renderBody = (
    item: MediaItem,
    fit: 'contain' | 'cover' | 'natural' = 'contain',
  ) =>
    item.kind === 'video' ? (
      <VideoTile
        item={item}
        // `player` gives the browser's own controls and its own sound, and
        // starts only when asked. Off by default, so every other gallery keeps
        // the silent looping wallpaper it was built with.
        mode={videoControls === true ? 'player' : 'ambient'}
        onMeasured={(w, h) => {
          recordAspect(item.src, w, h);
        }}
      />
    ) : (
      <img
        // `poster` is set only on documents, and is the rendered first page —
        // so a PDF reaching a layout with no card of its own still shows its
        // cover rather than an `<img>` pointed at a PDF, which draws nothing.
        src={item.poster ?? item.src}
        // The filename is the only description that exists. Empty rather than a
        // slug dressed up as prose: a screen reader announcing "img-4407" is
        // worse than it announcing nothing.
        alt=""
        onLoad={(event) => {
          recordAspect(
            item.src,
            event.currentTarget.naturalWidth,
            event.currentTarget.naturalHeight,
          );
        }}
        className={cn(
          'block w-full',
          fit === 'natural' && 'h-auto',
          fit === 'contain' && 'h-full object-contain',
          // `object-position: center` is the default, named here because the
          // brief asks for it explicitly.
          fit === 'cover' && 'h-full object-cover object-center',
        )}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    );

  /**
   * Column counts step down one breakpoint at a time.
   *
   * Written out rather than interpolated: Tailwind scans source text for class
   * names, so a template literal like `sm:grid-cols-${n}` produces no CSS at
   * all. These are the only counts the projects use.
   */
  const COLUMN_CLASS: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-2 sm:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
  };
  const gridColumns = COLUMN_CLASS[columns ?? 3] ?? COLUMN_CLASS[3];

  /* ---------------------------------------------------------------------- */
  /* Stills, then players                                                   */
  /* ---------------------------------------------------------------------- */

  if (layout === 'kind-split') {
    /**
     * Two blocks with different rules, because they are two different things:
     * the photographs are a gallery to look through, the clips are films to
     * watch. So the stills sit in a `columns` grid and open in the viewer,
     * while the clips get their own wider grid, real controls and sound, and
     * never start on their own.
     */
    const stills = items.filter((item) => item.kind !== 'video');
    const clips = items.filter((item) => item.kind === 'video');
    const clipKnown = clips
      .map((item) => aspects[item.src])
      .filter((a) => a !== undefined);
    const clipAspect =
      clipKnown.length > 0
        ? clipKnown.reduce((sum, a) => sum + a, 0) / clipKnown.length
        : DEFAULT_ASPECT;
    const known = stills.map((item) => aspects[item.src]).filter((a) => a !== undefined);
    const cellAspect =
      known.length > 0
        ? known.reduce((sum, a) => sum + a, 0) / known.length
        : DEFAULT_ASPECT;

    const stillBlock = stills.length > 0 && (
      <div className={cn('grid gap-[clamp(0.6rem,1vw,1rem)]', gridColumns)}>
        {stills.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => {
              onOpen?.(item);
            }}
            aria-label="Открыть"
            style={{ aspectRatio: String(cellAspect) }}
            className={cn(shell, onOpen && 'cursor-pointer')}
          >
            {renderBody(item, 'cover')}
          </button>
        ))}
      </div>
    );

    const clipBlock = clips.length > 0 && (
      <div
        className={cn(
          'grid gap-[clamp(0.6rem,1vw,1rem)]',
          COLUMN_CLASS[videoColumns] ?? COLUMN_CLASS[2],
        )}
      >
        {clips.map((item) => (
          <div
            key={item.src}
            className={shell}
            // With `uniformVideo` every cell is the same shared box — the
            // mean of the clips' own shapes — and the frame is fitted
            // inside it. Vertical clips that are a few pixels off 9:16
            // otherwise make their card taller and ripple the whole row.
            style={uniformVideo ? { aspectRatio: String(clipAspect) } : undefined}
          >
            <VideoTile
              item={item}
              mode={ambientVideo ? 'ambient' : 'player'}
              fill={uniformVideo}
              // Without this the clips are never measured, `clipAspect`
              // stays at the landscape default and a grid of verticals is
              // laid out in wide, squat boxes.
              onMeasured={(w, h) => {
                recordAspect(item.src, w, h);
              }}
            />
          </div>
        ))}
      </div>
    );

    // The film leads when a section is a piece of footage with supporting
    // frames under it, rather than a gallery that happens to end in a clip.
    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {videoFirst ? (
          <>
            {clipBlock}
            {stillBlock}
          </>
        ) : (
          <>
            {stillBlock}
            {clipBlock}
          </>
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Documents                                                              */
  /* ---------------------------------------------------------------------- */

  if (layout === 'document') {
    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {items.map((item) =>
          item.kind === 'document' ? (
            /**
             * A rendered cover turns the presentation into a card like the rest
             * of the gallery. Without one there is nothing to show but the file
             * itself, so the embedded viewer stays as the fallback.
             */
            item.poster === undefined ? (
              <DocumentView key={item.src} item={item} />
            ) : (
              <DocumentCover key={item.src} item={item} className={shell} />
            )
          ) : (
            <div key={item.src} className={shell}>
              {renderBody(item, 'natural')}
            </div>
          ),
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Lead image, then a grid                                                */
  /* ---------------------------------------------------------------------- */

  if (layout === 'grid' || layout === 'lead-grid') {
    const hasLead = layout === 'lead-grid';
    const [lead, ...rest] = items;
    // An opening block sits ahead of the main grid — after the lead when there
    // is one, at the very front when there is not.
    const pool = hasLead ? rest : items;
    const featured = pool.slice(0, featureRow);
    const remaining = pool.slice(featured.length);
    // A closing statement image, below the grid and at its own proportions.
    const tailCount = Math.min(tailFull ?? 0, remaining.length);
    const tail = tailCount > 0 ? remaining.slice(-tailCount) : [];
    const gridItems = tailCount > 0 ? remaining.slice(0, -tailCount) : remaining;

    /**
     * One shared aspect box, so the grid stays even however mixed the files
     * are, with `object-cover` inside it. The box is the mean of everything
     * measured so far, so a set of portraits gets a tall grid and a set of
     * landscapes a wide one instead of one shape letterboxing all of them.
     */
    const known = gridItems
      .map((item) => aspects[item.src])
      .filter((a) => a !== undefined);
    const cellAspect =
      known.length > 0
        ? known.reduce((sum, a) => sum + a, 0) / known.length
        : DEFAULT_ASPECT;

    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {hasLead && lead && (
          // Full width, own proportions — the lead is the section's statement,
          // so it is never cropped to a box.
          <button
            type="button"
            onClick={() => {
              onOpen?.(lead);
            }}
            aria-label="Открыть"
            className={cn(shell, onOpen && 'cursor-pointer')}
          >
            {renderBody(lead, 'natural')}
          </button>
        )}

        {featured.length > 0 && (
          <div
            className={cn(
              'grid gap-[clamp(0.6rem,1vw,1rem)]',
              COLUMN_CLASS[featureColumns ?? featured.length] ?? gridColumns,
            )}
          >
            {featured.map((item) => (
              <button
                key={item.src}
                type="button"
                onClick={() => {
                  onOpen?.(item);
                }}
                aria-label="Открыть"
                style={{ aspectRatio: String(cellAspect) }}
                className={cn(shell, onOpen && 'cursor-pointer')}
              >
                {renderBody(item, cellFit ?? 'cover')}
              </button>
            ))}
          </div>
        )}

        {gridItems.length > 0 && (
          <div className={cn('grid gap-[clamp(0.6rem,1vw,1rem)]', gridColumns)}>
            {gridItems.map((item) => (
              <button
                key={item.src}
                type="button"
                onClick={() => {
                  onOpen?.(item);
                }}
                aria-label="Открыть"
                style={{ aspectRatio: String(cellAspect) }}
                className={cn(shell, onOpen && 'cursor-pointer')}
              >
                {renderBody(item, cellFit ?? 'cover')}
              </button>
            ))}
          </div>
        )}

        {tail.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => {
              onOpen?.(item);
            }}
            aria-label="Открыть"
            className={cn(shell, onOpen && 'cursor-pointer')}
          >
            {renderBody(item, 'natural')}
          </button>
        ))}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Players                                                                */
  /* ---------------------------------------------------------------------- */

  if (layout === 'player') {
    /**
     * One clip per row, full width, with sound and controls.
     *
     * No `onOpen`: the element already offers fullscreen through its own
     * controls, and routing it through the image viewer would mean a second
     * element decoding the same file with the first still playing.
     */
    return (
      <div
        ref={rootRef}
        className={cn(
          'gap-[clamp(0.6rem,1vw,1rem)]',
          // One per row unless a column count is asked for; the grid keeps the
          // cards the same width with even gutters, and collapses to a single
          // column on small screens.
          (columns ?? 1) > 1 ? cn('grid', gridColumns) : 'flex flex-col',
        )}
      >
        {items.map((item) =>
          item.kind === 'video' ? (
            <div key={item.src} className={shell}>
              <VideoTile item={item} mode="player" />
            </div>
          ) : (
            // A still in a player section is a full-width feature — an award
            // screenshot, a poster — so it opens in the viewer like any other
            // image, while the clips beside it use their own controls.
            <button
              key={item.src}
              type="button"
              onClick={() => {
                onOpen?.(item);
              }}
              aria-label="Открыть изображение"
              className={cn(shell, onOpen && 'cursor-pointer')}
            >
              {renderBody(item, 'natural')}
            </button>
          ),
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Split by orientation                                                   */
  /* ---------------------------------------------------------------------- */

  if (layout === 'orientation') {
    /**
     * Portraits three-up, landscapes full width, decided by measured shape.
     *
     * Orientation is not knowable at build time — the bundler hands back URLs,
     * not dimensions — so it comes from each clip's own metadata as it arrives.
     * Unmeasured items are assumed portrait rather than landscape: this section
     * is predominantly vertical, so guessing that way means the few landscapes
     * drop out of the grid once measured, instead of nine portraits each
     * briefly rendering at full width and then collapsing. `preload="metadata"`
     * is what makes that settle in a beat.
     *
     * Nothing is hard-coded to nine. Add a tenth portrait and the grid grows a
     * row; add a landscape and it joins the stack below.
     */
    const isLandscape = (item: MediaItem) => (aspects[item.src] ?? 0.6) >= 1;
    const portraits = items.filter((item) => !isLandscape(item));
    const landscapes = items.filter(isLandscape);

    // One shared box, so every card in the grid is identical. Taken from the
    // portraits themselves rather than assumed to be 9:16.
    const measured = portraits
      .map((item) => aspects[item.src])
      .filter((a) => a !== undefined);
    const cellAspect =
      measured.length > 0
        ? measured.reduce((sum, a) => sum + a, 0) / measured.length
        : 0.6;

    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {portraits.length > 0 && (
          <div className="grid grid-cols-2 gap-[clamp(0.6rem,1vw,1rem)] sm:grid-cols-3">
            {portraits.map((item) => (
              <div
                key={item.src}
                style={{ aspectRatio: String(cellAspect) }}
                className={shell}
              >
                {renderBody(item)}
              </div>
            ))}
          </div>
        )}

        {landscapes.map((item) => (
          // Full width, own proportions — `h-auto` rather than a fixed box, so
          // an ultra-wide clip is never cropped or letterboxed.
          <div key={item.src} className={shell}>
            {renderBody(item, 'natural')}
          </div>
        ))}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Fixed three-column grid                                                */
  /* ---------------------------------------------------------------------- */

  if (layout === 'grid3') {
    /**
     * Every cell shares one aspect box, so the grid is even however mixed the
     * files are, and the contents are `object-contain` so nothing is cropped.
     * The box is the mean of everything measured so far — a set of portraits
     * gets a tall grid, a set of landscapes a wide one, rather than one
     * compromise shape letterboxing all of them.
     */
    const known = items.map((item) => aspects[item.src]).filter((a) => a !== undefined);
    const cellAspect =
      known.length > 0
        ? known.reduce((sum, a) => sum + a, 0) / known.length
        : DEFAULT_ASPECT;

    return (
      <div
        ref={rootRef}
        className="grid grid-cols-2 gap-[clamp(0.6rem,1vw,1rem)] sm:grid-cols-3"
      >
        {items.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => {
              onOpen?.(item);
            }}
            aria-label="Открыть"
            style={{ aspectRatio: String(cellAspect) }}
            className={cn(shell, onOpen && 'cursor-pointer')}
          >
            {renderBody(item, 'cover')}
          </button>
        ))}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Fixed rows                                                             */
  /* ---------------------------------------------------------------------- */

  if (layout === 'rows' && rowPattern && rowPattern.length > 0) {
    /**
     * Split into the requested rows.
     *
     * Each row is its own grid of equal columns, so every card in it is exactly
     * 1/N of the width and — because they share one aspect box — exactly the
     * same height. The pictures inside are `object-contain`, so nothing is
     * cropped or stretched; a photo that is not the row's shape simply sits
     * within its card.
     *
     * The row's aspect is the mean of its own pictures, measured as they load,
     * so a row of portraits gets a tall box and a row of landscapes a wide one
     * instead of one compromise shape letterboxing everything.
     */
    const authored: MediaItem[][] = [];
    let cursor = 0;
    for (let r = 0; cursor < items.length; r += 1) {
      const size = rowPattern[Math.min(r, rowPattern.length - 1)] ?? 1;
      authored.push(items.slice(cursor, cursor + size));
      cursor += size;
    }

    // On a phone a row of three or four is a strip of thumbnails; the same
    // pictures in the same order, two to a row, are legible. Above the
    // breakpoint the authored pattern is used exactly as written.
    const rows = compact ? compactRows(authored) : authored;

    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {rows.map((row, index) => {
          const known = row
            .map((item) => aspects[item.src])
            .filter((a) => a !== undefined);
          const rowAspect =
            known.length > 0
              ? known.reduce((sum, a) => sum + a, 0) / known.length
              : DEFAULT_ASPECT;

          return (
            <div
              key={`row-${String(index)}`}
              className="grid gap-[clamp(0.6rem,1vw,1rem)]"
              style={{
                gridTemplateColumns: `repeat(${String(row.length)}, minmax(0, 1fr))`,
              }}
            >
              {row.map((item) =>
                /**
                 * A PDF in a row of photographs is a card like the rest, not an
                 * embedded viewer — see `DocumentCover`. Without this branch it
                 * would reach `renderBody` and be handed to an `<img>`, which
                 * renders a broken picture.
                 */
                item.kind === 'document' ? (
                  <DocumentCover
                    key={item.src}
                    item={item}
                    aspect={rowAspect}
                    className={shell}
                  />
                ) : (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() => {
                      onOpen?.(item);
                    }}
                    aria-label="Открыть изображение"
                    style={{ aspectRatio: String(rowAspect) }}
                    className={cn(shell, onOpen && 'cursor-pointer')}
                  >
                    {renderBody(item)}
                  </button>
                ),
              )}
            </div>
          );
        })}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Two-up                                                                 */
  /* ---------------------------------------------------------------------- */

  if (layout === 'editorial') {
    /**
     * One long strip on an authored row rhythm.
     *
     * Two things make it read as art direction rather than a gallery. The
     * *rhythm* varies how many pictures share a row — one, two or three — so
     * the eye gets a full-width statement, then a pair, then a small group,
     * and never settles into a grid. And each row is *justified*: every
     * picture keeps its own proportions and the row is filled by giving the
     * wider one more width, so within a row a landscape really is wider than
     * the portrait beside it and nothing is cropped to make them match.
     *
     * The sequence is authored — see the `lead` list in `showcase.ts` — because
     * the order is a colour progression, not a filename sort.
     */
    const rhythm = rowPattern && rowPattern.length > 0 ? rowPattern : EDITORIAL_RHYTHM;

    const strip: MediaItem[][] = [];
    let at = 0;
    for (let r = 0; at < items.length; r += 1) {
      const size = rhythm[r % rhythm.length] ?? 1;
      strip.push(items.slice(at, at + size));
      at += size;
    }

    // A leftover picture joins the row above rather than standing alone across
    // the full width. The rhythm cannot divide every possible count, and one
    // picture blown up to the column width is exactly the lonely full-bleed the
    // strip is meant to avoid.
    const last = strip.at(-1);
    if (strip.length > 1 && last?.length === 1) {
      strip.pop();
      const previous = strip.at(-1);
      if (previous) strip[strip.length - 1] = [...previous, ...last];
    }

    // The rhythm's threes are what art-direct the strip on a wide panel and
    // what reduce it to thumbnails on a phone. Capped, in order — the ones and
    // twos, which carry most of the rhythm, survive intact.
    const rendered = compact ? compactRows(strip) : strip;

    return (
      <div ref={rootRef} className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
        {rendered.map((row, index) => (
          <div
            key={`strip-${String(index)}`}
            className="flex gap-[clamp(0.6rem,1vw,1rem)]"
          >
            {row.map((item) => {
              const aspect = aspects[item.src] ?? DEFAULT_ASPECT;
              return (
                <button
                  key={item.src}
                  type="button"
                  onClick={() => {
                    onOpen?.(item);
                  }}
                  aria-label="Открыть изображение"
                  style={{
                    flexGrow: aspect,
                    flexBasis: `${String(aspect * ROW_HEIGHT)}px`,
                    aspectRatio: String(aspect),
                  }}
                  className={cn(shell, 'min-w-0', onOpen && 'cursor-pointer')}
                >
                  {renderBody(item)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  if (layout === 'pair') {
    return (
      <div
        ref={rootRef}
        className="grid grid-cols-1 gap-[clamp(0.6rem,1vw,1rem)] sm:grid-cols-2"
      >
        {items.map((item) => (
          <div key={item.src} className={shell}>
            {item.kind === 'video' ? (
              // `h-auto w-full` keeps the clip's own frame — half the content
              // width each, which is several times the old tile size.
              <VideoTile
                item={item}
                onMeasured={(w, h) => {
                  recordAspect(item.src, w, h);
                }}
              />
            ) : (
              <img
                src={item.src}
                alt=""
                className="block h-auto w-full"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Justified rows                                                         */
  /* ---------------------------------------------------------------------- */

  return (
    <div
      ref={rootRef}
      className="flex flex-wrap gap-[clamp(0.6rem,1vw,1rem)]"
      // Rows can only be flush if every tile in one shares a height, which is
      // what `align-items: stretch` on a wrapped flex line already gives.
    >
      {items.map((item) => {
        const aspect = aspects[item.src] ?? DEFAULT_ASPECT;
        const style = {
          flexGrow: aspect,
          flexBasis: `${String(aspect * ROW_HEIGHT)}px`,
          aspectRatio: String(aspect),
        };

        /**
         * A presentation is a card that opens the file, not a picture that
         * opens the lightbox — the cover is a rendering of page one, and
         * enlarging it would show page one bigger rather than the document.
         */
        if (item.kind === 'document' && item.poster !== undefined) {
          return (
            <div key={item.src} style={style}>
              <DocumentCover item={item} className={cn(shell, 'h-full')} />
            </div>
          );
        }

        return onOpen ? (
          <button
            key={item.src}
            type="button"
            onClick={() => {
              onOpen(item);
            }}
            aria-label="Открыть изображение"
            style={style}
            className={cn(shell, 'cursor-pointer')}
          >
            {renderBody(item)}
          </button>
        ) : (
          <div key={item.src} style={style} className={shell}>
            {renderBody(item)}
          </div>
        );
      })}

      {/* Absorb the leftover on the final row so it cannot stretch one picture
          across the whole width. Zero height, so they occupy no row of their
          own. */}
      {[0, 1, 2].map((n) => (
        <span
          key={`spacer-${String(n)}`}
          aria-hidden="true"
          className="h-0 grow-[10]"
          style={{ flexBasis: `${String(DEFAULT_ASPECT * ROW_HEIGHT)}px` }}
        />
      ))}
    </div>
  );
}
