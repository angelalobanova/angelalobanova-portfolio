import { useState } from 'react';
import { Link } from 'react-router';

import { getProjectYear } from '@/data/showcase';
import { projectPath } from '@/routes/paths';
import type { Project } from '@/types';

export interface ProjectCardProps {
  readonly project: Project;
  /**
   * Cards above the fold decode eagerly; the rest wait until they approach the
   * viewport. Passed down rather than guessed here — only the grid knows a
   * card's position.
   */
  readonly priority: boolean;
}

/**
 * One project in the grid: cover, title, year.
 *
 * The whole card is the link. A single `<Link>` wrapping everything — rather
 * than a linked title with a separately clickable tile — is what makes the
 * entire surface clickable *and* leaves exactly one tab stop and one
 * announcement per project.
 *
 * ---------------------------------------------------------------------------
 * WHY THE COVER IS `object-contain` ON A TILE, NOT `object-cover`
 * ---------------------------------------------------------------------------
 * The artwork is cut-out product photography on black, composed to the edge of
 * its own frame. The tile is a square, and the heroes are portrait — `cover`
 * would therefore crop the top and bottom off every one of them: the character's
 * head, the top of the bottle. `contain` fits each cover inside the square
 * whole, at its own aspect ratio. Because both tile and artwork are the same
 * true black, the letterboxing either side is invisible; what a visitor sees is
 * a grid of identically sized squares with the work centred in them.
 */
export function ProjectCard({ project, priority }: ProjectCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <Link
      to={projectPath(project.slug)}
      // Opts this navigation into the browser's view transition, so the grid
      // and the project cross-fade instead of cutting. Where the API is not
      // supported the navigation is exactly as it was — there is no fallback to
      // maintain and nothing to feature-detect.
      viewTransition
      /* ----------------------------------------------------------------
         HOVER: BORDER + GLOW + LIFT

         `scale` is a separate CSS property in Tailwind v4, so it composes
         with transforms instead of overwriting them. Scale is a paint-time
         property: the card grows over its neighbours without taking any
         more grid space, so nothing around it moves.

         `relative z-0` with `hover:z-10` is what stops the growing card
         being painted *under* the cards to its right and below. Without it
         the enlargement is clipped along two edges by neighbours that
         happen to come later in the DOM — the grid itself never clips it.

         Two shadows: a deep black one that lifts the card off the page, and
         a wide, very faint white one that is the glow. Both are stated in
         the resting state too, at zero, so the transition has something to
         interpolate from and the card settles back as smoothly as it grew.

         320 ms on a long decelerating curve — the house easing. The 200 ms
         `ease-out` this replaces read as a snap at 1.04.
         ---------------------------------------------------------------- */
      className="group relative z-0 block scale-100 shadow-[0_0_0_0_rgb(0_0_0/0),0_0_0_0_rgb(255_255_255/0)] transition-[scale,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:z-10 hover:scale-[1.04] hover:shadow-[0_22px_60px_-14px_rgb(0_0_0/0.95),0_0_46px_-6px_rgb(255_255_255/0.10)] focus-visible:z-10 focus-visible:scale-[1.04] focus-visible:shadow-[0_22px_60px_-14px_rgb(0_0_0/0.95),0_0_46px_-6px_rgb(255_255_255/0.10)] focus-visible:outline-none"
    >
      {/* `brightness` sits on the tile rather than on the picture, so it does
          not have to share a transition with the cover's own 500 ms fade-in —
          the lift needs to feel immediate, the fade does not. It is a filter,
          so it costs no layout. */}
      <div className="relative aspect-square overflow-hidden rounded-lg bg-white/[0.025] ring-1 ring-white/[0.06] brightness-100 transition-[--tw-ring-color,filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:ring-white/[0.18] group-hover:brightness-[1.08] group-focus-visible:ring-white/40 group-focus-visible:brightness-[1.08]">
        <img
          src={project.heroImage.src}
          alt={project.heroImage.alt}
          // Intrinsic size is declared so the browser reserves the box before
          // the file arrives — the grid never reflows as covers stream in.
          width={project.heroImage.width}
          height={project.heroImage.height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => {
            setIsLoaded(true);
          }}
          // Fades in rather than appearing: a dozen covers popping in as you
          // scroll is the one thing that makes a premium grid feel cheap.
          className="size-full object-contain opacity-0 transition-opacity duration-500 ease-out"
          style={isLoaded ? { opacity: 1 } : undefined}
        />

        {/* The "you can open this" cue, and *only* a cue: the whole card is
            one link, so a click anywhere on it — artwork, empty space, title —
            opens the project. Nothing to aim at. */}
        <span
          aria-hidden="true"
          className="absolute right-2.5 bottom-2.5 grid size-7 -translate-x-1 place-items-center rounded-full border border-white/25 bg-black/40 text-white opacity-0 backdrop-blur-[10px] transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>

      <div className="mt-[0.9rem] flex items-baseline justify-between gap-4">
        {/* One line, always. A long title ellipsises rather than wrapping and
            pushing the row below it out of alignment. */}
        <h3 className="min-w-0 truncate font-sans text-[clamp(0.875rem,1vw,1rem)] leading-tight font-light tracking-[-0.01em] text-content">
          {project.title}
        </h3>
        <p className="shrink-0 text-[clamp(0.625rem,0.75vw,0.75rem)] leading-tight font-light text-content/45 tabular-nums">
          {getProjectYear(project)}
        </p>
      </div>
    </Link>
  );
}
