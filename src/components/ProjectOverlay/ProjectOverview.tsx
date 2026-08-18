import type { MediaItem } from '@/data/projectMedia';
import { cn } from '@/utils';

import { MediaGallery } from './MediaGallery';
import { VideoTile } from './VideoTile';

export interface ProjectOverviewProps {
  readonly items: readonly MediaItem[];
  readonly transitionKey: string;
  readonly onOpen: (item: MediaItem) => void;
}

/** The card shell, shared so the lead images match the gallery exactly. */
const CARD = cn(
  'group block w-full cursor-pointer overflow-hidden rounded-[1.125rem]',
  'border border-white/[0.07] bg-white/[0.025]',
  'shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9)]',
  'transition-[transform,border-color,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
  'hover:-translate-y-1 hover:border-white/[0.16] hover:bg-white/[0.05]',
);

/**
 * The «Обзор» tab.
 *
 * A composed opening rather than a uniform grid: hero, then one full-width
 * image, then a pair at half width each, then everything else falls into the
 * ordinary gallery. The first three carry the project, so they are given the
 * room; the rest are an index.
 *
 * "First" means first by filename — the only ordering available without a
 * manifest — except that a file named `…hero…` is promoted to the front (see
 * `projectMedia.ts`). No code decides which picture leads.
 */
function FullWidthCard({
  item,
  onOpen,
}: {
  readonly item: MediaItem;
  readonly onOpen: (item: MediaItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        onOpen(item);
      }}
      aria-label="Открыть изображение"
      className={CARD}
    >
      {/* Per file kind, not per assumption: project 003's lead section holds
          clips, not stills. */}
      {item.kind === 'video' ? (
        <VideoTile item={item} />
      ) : (
        <img
          src={item.src}
          alt=""
          // `h-auto` keeps the item's own proportions across the full width.
          className="block h-auto w-full"
          loading="eager"
          decoding="async"
          draggable={false}
        />
      )}
    </button>
  );
}

export function ProjectOverview({ items, transitionKey, onOpen }: ProjectOverviewProps) {
  const [hero, lead, pairLeft, pairRight, ...rest] = items;
  if (!hero) return null;

  const pair = [pairLeft, pairRight].filter((item) => item !== undefined);

  return (
    <div className="flex flex-col gap-[clamp(0.6rem,1vw,1rem)]">
      <FullWidthCard item={hero} onOpen={onOpen} />
      {lead && <FullWidthCard item={lead} onOpen={onOpen} />}

      {pair.length > 0 && (
        // Exact halves of the same width the full-width cards use, so the block
        // above and the pair below line up on both edges. A shared aspect box
        // plus `object-cover` is what makes the two the same height when their
        // pictures are different shapes — the one place in this tab where
        // filling the card wins over showing the whole frame.
        <div className="grid grid-cols-2 gap-[clamp(0.6rem,1vw,1rem)]">
          {pair.map((item) => (
            <button
              key={item.src}
              type="button"
              onClick={() => {
                onOpen(item);
              }}
              aria-label="Открыть изображение"
              className={cn(CARD, 'aspect-[4/3]')}
            >
              {item.kind === 'video' ? (
                <VideoTile item={item} />
              ) : (
                <img
                  src={item.src}
                  alt=""
                  className="block h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              )}
            </button>
          ))}
        </div>
      )}

      {rest.length > 0 && (
        <MediaGallery
          items={rest}
          transitionKey={`${transitionKey}-rest`}
          onOpen={onOpen}
        />
      )}
    </div>
  );
}
