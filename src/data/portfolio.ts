/**
 * The portfolio index — every project the site shows, in display order.
 *
 * This is what the Projects Gallery renders and what the project viewer pages
 * through. There is no second list anywhere: the grid, the viewer's
 * previous/next and the `01 / 20` counter all read from here, so they cannot
 * disagree about what the portfolio contains or what order it is in.
 *
 * ---------------------------------------------------------------------------
 * ADDING A PROJECT
 * ---------------------------------------------------------------------------
 * Append a seed to `PROJECT_ENTRIES` in `projects.ts` with a real `heroImage`.
 * That is the whole change — the project appears at the end of the grid with
 * its cover, title, year and link, and no file in `components/ProjectsGallery`
 * is touched. Name its slug in {@link CURATED_ORDER} only to place it earlier
 * than the end.
 *
 * Entries still carrying the placeholder frame are held back automatically. A
 * grid of identical black rectangles is not a portfolio, and an unfinished
 * project should not be publishable by accident.
 */

import { PLACEHOLDER_IMAGE_SRC } from './placeholders';
import { publishedProjects } from './queries';

/**
 * The order Angela approved, front of the grid first.
 *
 * Not a whitelist. Anything published with real artwork and *not* named here
 * still appears — it simply follows, in the order it was added to
 * `PROJECT_ENTRIES`.
 */
const CURATED_ORDER: readonly string[] = [
  'yokimi',
  'tanuki',
  'phuket-fashion-week',
  'coming-soon-ai-commercial',
  'chico-roco',
  'soyuzmultfilm',
  'claude-code',
  'coming-soon-packaging-design',
  'stoika',
  'chameleon-gin',
  'costa-coffee',
  'neoxid',
  // Imported 2026-08-07 from `main_images/`, in Angela's own numbering:
  // project_013 … project_020 become positions 13 … 20 of the grid.
  'fluffy-bites',
  'carazzo',
  'abrau-mix',
  'parvarda',
  'monstro-mix',
  'vmlyr-commerce',
  'coca-cola',
  'raznoye',
];

/** A project is ready to show once it has artwork of its own. */
const hasArtwork = (src: string) => src !== PLACEHOLDER_IMAGE_SRC;

/**
 * Whether a project belongs in the grid.
 *
 * Artwork is the usual qualifier — it is what keeps half-finished records out
 * of a public surface. Naming a slug in {@link CURATED_ORDER} overrides it:
 * that is Angela placing a project deliberately, and a project she has opened
 * with a placeholder cover should stand in its slot until the real one arrives.
 */
const isListed = (project: { slug: string; heroImage: { src: string } }) =>
  CURATED_ORDER.includes(project.slug) || hasArtwork(project.heroImage.src);

const rank = (slug: string) => {
  const position = CURATED_ORDER.indexOf(slug);
  return position === -1 ? CURATED_ORDER.length : position;
};

export const PORTFOLIO_PROJECTS = publishedProjects
  .filter(isListed)
  // Stable: equal ranks — i.e. everything not curated — keep `PROJECT_ENTRIES`
  // order, which is what makes "the next available position" the end of the
  // grid rather than somewhere arbitrary in the middle.
  .toSorted((a, b) => rank(a.slug) - rank(b.slug));

/** Position of a project in the index, or `-1`. Used by the viewer. */
export function portfolioIndexOf(slug: string): number {
  return PORTFOLIO_PROJECTS.findIndex((project) => project.slug === slug);
}
