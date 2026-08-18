import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { PAGE_INSET } from '@/styles/layout';
import type { Project } from '@/types';
import { cn } from '@/utils';

import { ProjectCard } from './ProjectCard';

export interface ProjectsGalleryProps {
  readonly projects: readonly Project[];
  /** Restores the visitor's place on return from a project. */
  readonly restoreScroll?: boolean;
}

/**
 * How many covers are fetched immediately rather than on approach.
 *
 * One full desktop row at the widest count. Everything below it is
 * `loading="lazy"`, which defers
 * the fetch until the browser judges the image to be nearing the viewport —
 * cheaper and better calibrated than an IntersectionObserver of our own, and it
 * costs no main-thread work at all while scrolling.
 */
const EAGER_COVERS = 7;

/**
 * The Projects Gallery — the portfolio's permanent index.
 *
 * Entirely data-driven: it renders whatever list it is handed, in that list's
 * order, and derives every card from the project's own record. There is no
 * per-project configuration here and no place to add one — a new project
 * appears because the data changed, never because this file did.
 *
 * ---------------------------------------------------------------------------
 * A STRICT GRID, DELIBERATELY
 * ---------------------------------------------------------------------------
 * Equal columns and implicit rows: every card is the same square, every row
 * shares one baseline, and the gaps are the two values below. No offsets, no
 * staggering, no per-column positioning — a masonry variant was tried and
 * rejected.
 *
 * The desktop column count comes from the *count of projects*, so the grid
 * always comes out as full rows rather than a ragged last one: twenty run five
 * across in four rows, twenty-one run seven across in three. Adding the
 * twenty-first project is the whole change — this file does not need editing
 * for the grid to rebuild itself.
 *
 * The page scrolls if the rows do not fit. Forcing all of them into one
 * viewport was tried and reverted: on a 900px-tall screen it drove the covers
 * down to ~150px, and legibility matters more than the absence of a scrollbar.
 *
 * Hovering a card dims every other card — see the `project-grid` utility in
 * `utilities.css`. It is one rule on the grid rather than an effect per card,
 * which is also the only way a card can know that a *different* card is
 * hovered.
 *
 * ---------------------------------------------------------------------------
 * WIDE, WITH SMALL GAPS
 * ---------------------------------------------------------------------------
 * This page does not use `layout-container`. That utility caps the page at
 * 90rem and holds a generous gutter, which is right for reading and wrong for
 * a contact sheet: at 1920 it would leave a third of the screen empty. Here the
 * grid takes ~87% of the viewport, so the work is large and the twenty covers
 * read as one composition rather than twenty separate cards.
 *
 * The gaps are deliberately modest but visible — enough air that each cover is
 * its own object, not so much that the sheet falls apart into twenty cards.
 *

 * The column classes are written out rather than composed. Tailwind scans
 * source *text*, so an interpolated `grid-cols-${n}` produces no CSS at all.
 */
export function ProjectsGallery({
  projects,
  restoreScroll = false,
}: ProjectsGalleryProps) {
  useScrollRestoration('projects-gallery', restoreScroll);

  /**
   * Columns on a desktop, from the number of projects.
   *
   * Seven when the collection divides evenly by seven — twenty-one in three
   * rows — and five otherwise, which is twenty in four. Both counts leave no
   * short final row, which is the point: a ragged tail reads as an accident.
   */
  const desktopColumns = projects.length % 7 === 0 ? 7 : 5;

  return (
    <section
      aria-label="Проекты"
      // `PAGE_INSET` is ~6.5% either side, so the grid is ~87% of the
      // viewport — and the rail above imports the same value, so the two right
      // edges coincide.
      className={cn(
        PAGE_INSET,
        'pt-[clamp(5.5rem,10vh,7.5rem)] pb-[clamp(2rem,5vh,4rem)]',
      )}
    >
      {/* The page's heading, and it is deliberately invisible.
          ------------------------------------------------------------------
          The gallery has no drawn title: the work is the title, which is the
          composition Angela approved and nothing here changes it. But a page
          with no `h1` is a page that tells a search engine and a screen reader
          nothing about what it is, and the covers cannot say it — their `alt`
          text describes one project each.

          `sr-only` takes it out of the layout entirely — no box, no space, no
          effect on the grid above or below — while leaving it first in the
          document, which is where a heading belongs. */}
      <h1 className="sr-only">Портфолио Анжелы Лобановой — проекты</h1>

      {/* Columns step down one at a time: five on a desktop, four on a laptop,
          three on a tablet, two on a phone. Two and not one at the bottom —
          a single column puts a 349px cover on a 375px screen and twenty rows
          under it, which is a long scroll for no gain. At two, a card is still
          ~168px: comfortably above the 44px tap target, plainly legible, and
          the whole portfolio is half as far away. */}
      {/* Columns step down one at a time below the desktop count, so the
          covers never get small: four on a laptop, three on a tablet, two on a
          phone. Two and not one at the bottom — a single column puts a 349px
          cover on a 375px screen and twenty rows under it, which is a long
          scroll for no gain. At two, a card is still ~168px: comfortably above
          the 44px tap target and plainly legible.

          Both desktop counts are written out. Tailwind scans source *text*, so
          an interpolated `xl:grid-cols-${n}` produces no CSS at all. */}
      <ul
        className={cn(
          'grid grid-cols-2 gap-x-[clamp(0.75rem,1.5vw,1.5rem)] gap-y-[clamp(1.25rem,2.4vw,2.25rem)] project-grid sm:grid-cols-3 lg:grid-cols-4',
          desktopColumns === 7 ? 'xl:grid-cols-7' : 'xl:grid-cols-5',
        )}
      >
        {projects.map((project, index) => (
          <li key={project.id}>
            <ProjectCard project={project} priority={index < EAGER_COVERS} />
          </li>
        ))}
      </ul>
    </section>
  );
}
