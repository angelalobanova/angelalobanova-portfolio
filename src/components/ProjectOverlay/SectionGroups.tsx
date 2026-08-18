import type { MediaItem } from '@/data/projectMedia';
import type { ShowcaseGroup, ShowcaseTab } from '@/types';

import { MediaGallery } from './MediaGallery';

export interface SectionGroupsProps {
  readonly groups: readonly ShowcaseGroup[];
  /** The tab the groups belong to — its layout settings apply to each block. */
  readonly tab: ShowcaseTab;
  readonly onOpen: (item: MediaItem) => void;
}

/**
 * A section that reads as one page but is made of several folders.
 *
 * ---------------------------------------------------------------------------
 * WHY A SECTION WOULD HAVE BLOCKS AT ALL
 * ---------------------------------------------------------------------------
 * Every other section on the site is one folder of files, and one gallery is
 * the whole of it. Project 02's «Тануки» arrived already sorted — «фото еды»,
 * «брендинг», «меню» — and the three are not three sections: they are one body
 * of work that happens to come in three parts. Splitting them into tabs would
 * bury the smaller two; running them together would lose the distinction
 * entirely.
 *
 * So: one tab, one scroll, three labelled blocks. Each block is an ordinary
 * `MediaGallery`, which is what keeps the parts consistent with the rest of the
 * site — the same cards, the same PDF covers, the same entrance.
 *
 * The heading is deliberately quiet. It is a label on a run of pictures, not a
 * title competing with them, so it sits at the small size, muted, with the air
 * above it doing most of the separating.
 */
export function SectionGroups({ groups, tab, onOpen }: SectionGroupsProps) {
  return (
    <div className="flex flex-col gap-[clamp(1.75rem,3.4vw,3rem)]">
      {groups.map((group) => {
        /**
         * The block's own layout wins, and the section's is the fallback — a
         * run of photographs and a shelf of presentations are different things
         * and need not be arranged alike.
         *
         * `overview` never reaches a block: it is the opening composition for a
         * whole project, and a block inside a section is not that.
         */
        const inherited = group.layout ?? tab.layout;
        const layout = inherited === 'overview' ? 'gallery' : inherited;

        return (
          <section
            key={group.id}
            className="flex flex-col gap-[clamp(0.55rem,1vw,0.9rem)]"
          >
            {/**
             * The description's own typography, one step up in size.
             *
             * `font-sans` is the load-bearing part and the reason these read
             * wrong before: `base.css` sets every `h1`–`h6` in `--font-display`,
             * the editorial serif, so an `<h3>` is in a different face from the
             * prose before a single class is applied. Naming the sans here opts
             * this one heading out of that rule.
             *
             * Everything else is lifted from `ProjectBody` verbatim —
             * `font-light`, `leading-[1.75]`, the body colour, and no tracking of
             * its own, since the display face carries a negative one. Hierarchy
             * comes from size alone: one step above the prose, nothing else.
             */}
            <h3 className="font-sans text-[clamp(0.8125rem,0.95vw,0.9375rem)] leading-[1.75] font-light tracking-normal text-content-body">
              {group.label}
            </h3>

            <MediaGallery
              items={group.items}
              /**
               * Keyed per block, so each one plays its own entrance rather than
               * every gallery on the tab re-running whenever any of them changes.
               */
              transitionKey={`${tab.id}:${group.id}`}
              onOpen={onOpen}
              layout={layout}
              columns={group.columns ?? tab.columns}
              /**
               * A row pattern counts positions from the start of a run, and each
               * block is its own run — so it comes from the block, never from the
               * section, which would count all three together.
               */
              rowPattern={group.rowPattern}
              featureRow={tab.featureRow}
              featureColumns={tab.featureColumns}
              videoColumns={tab.videoColumns}
              cellFit={tab.cellFit}
              uniformVideo={tab.uniformVideo}
              tailFull={tab.tailFull}
              videoFirst={tab.videoFirst}
              ambientVideo={tab.ambientVideo}
              videoControls={tab.videoControls}
            />
          </section>
        );
      })}
    </div>
  );
}
