/**
 * Placeholder content factories.
 *
 * Every value in this file is scaffolding, not real content. It exists so the
 * data layer is complete and type-correct before final assets and copy arrive.
 *
 * ---------------------------------------------------------------------------
 * REPLACING PLACEHOLDER DATA
 * ---------------------------------------------------------------------------
 * Each constant below is the single point of change for one kind of missing
 * content. Search for `PLACEHOLDER_` to find everything still outstanding:
 *
 *   PLACEHOLDER_IMAGE_SRC   → drop real files into `public/` (or import them)
 *   PLACEHOLDER_YEAR        → set the real year per project
 *   PLACEHOLDER_ACCENT      → set the real accent colour per project
 *   PLACEHOLDER_ROLE        → set Angela's real contribution per project
 *
 * No invented case-study narrative, award or metric appears anywhere in this
 * data layer. Descriptions are explicitly marked as awaiting copy, and every
 * `achievements` array is empty rather than populated with plausible fiction.
 */

import type { GalleryImage, HexColor } from '@/types';

/** Neutral black frame, sized by the consumer. Replace per project. */
export const PLACEHOLDER_IMAGE_SRC = '/placeholders/project.svg';

/**
 * The same frame at 9:16, for a section awaiting phone screenshots.
 *
 * A separate file rather than the landscape one stretched: the frames stand in
 * for Reels statistics, and a section laid out at the wrong aspect would have
 * to be re-laid-out when the real pictures arrive. At the right one, dropping
 * them into the folder replaces the frames and nothing moves.
 */
export const PLACEHOLDER_REEL_SRC = '/placeholders/reel.svg';

/** Stand-in year. Replace with each project's real year. */
export const PLACEHOLDER_YEAR = 2025;

/**
 * Stand-in accent. Deliberately identical across all projects — a different
 * invented colour per project would look like real brand data and quietly
 * survive into production.
 */
export const PLACEHOLDER_ACCENT: HexColor = '#FFFFFF';

/** Stand-in role. Replace with Angela's real contribution per project. */
export const PLACEHOLDER_ROLE = 'Role to be confirmed';

/** Landscape hero dimensions used by the placeholder frames. */
const HERO_WIDTH = 1600;
const HERO_HEIGHT = 1000;

/**
 * A placeholder hero still.
 *
 * @param title Project title, used to build meaningful alt text.
 */
export function placeholderHeroImage(title: string) {
  return {
    src: PLACEHOLDER_IMAGE_SRC,
    alt: `${title} — placeholder hero image`,
    width: HERO_WIDTH,
    height: HERO_HEIGHT,
  } as const;
}

/**
 * A placeholder gallery of `count` still frames.
 *
 * Ids are derived from the project slug so they are stable and unique across
 * the whole site, which matters once shared-element transitions between the
 * gallery and the viewer are built.
 */
export function placeholderGallery(
  slug: string,
  title: string,
  count = 4,
): readonly GalleryImage[] {
  return Array.from({ length: count }, (_unused, index) => ({
    kind: 'image' as const,
    id: `${slug}-frame-${String(index + 1).padStart(2, '0')}`,
    src: PLACEHOLDER_IMAGE_SRC,
    alt: `${title} — placeholder frame ${String(index + 1)}`,
    width: HERO_WIDTH,
    height: HERO_HEIGHT,
  }));
}

/** Marked-up stand-in for a project's card copy. */
export function placeholderShortDescription(title: string): string {
  return `Placeholder summary for ${title}. Final copy to be supplied.`;
}

/** Marked-up stand-in for a project's viewer intro copy. */
export function placeholderLongDescription(title: string): string {
  return (
    `Placeholder description for ${title}. This text is scaffolding for the ` +
    `data layer and carries no case-study detail; replace it with the real ` +
    `project write-up.`
  );
}
