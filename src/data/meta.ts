/**
 * What each page says about itself to a search engine or a chat preview.
 *
 * ---------------------------------------------------------------------------
 * WHY THE COPY LIVES HERE AND NOT IN THE PAGES
 * ---------------------------------------------------------------------------
 * The house rule is that content and copy live in `src/data/`, typed against
 * `src/types/`. A title is copy: it is the first sentence anyone reads about
 * this portfolio, usually before they have seen a pixel of it. Keeping it beside
 * the projects means it is edited where everything else is edited, and a page
 * component stays a component.
 *
 * A project's own `seo` field — which `ContentEntry` has always carried — wins
 * over everything derived here. Nothing sets it yet; when Angela wants one
 * project to introduce itself differently, that is where it goes, and no code
 * changes.
 */

import type { Project } from '@/types';

/** Everything that is true of the site regardless of which page is open. */
export const SITE = {
  name: 'Angela Lobanova',
  /**
   * The home title, and the suffix every other page ends with.
   *
   * Kept identical to the `<title>` in `index.html` so the first paint and the
   * hydrated page agree — a title that changes a beat after load is what makes
   * a share preview capture the wrong one.
   */
  title: 'Angela Lobanova — AI Designer',
  description:
    'Портфолио Анжелы Лобановой — арт-директора и AI-дизайнера. Брендинг, упаковка, AI-контент, видео и анимация, 3D для брендов, продуктов и медиа.',
  /**
   * The share image — the one asset here that exists only for sharing.
   *
   * 1200×630 JPEG, which is what Open Graph asks for and what every scraper
   * reads without argument. It is composed from the Tanuki cover on the site's
   * own black rather than drawn separately, so a preview looks like the site;
   * the cover itself is untouched and still ships as WebP.
   *
   * ⚠️ Kept in step with the same tag in `index.html`, which is the one a
   * crawler that does not run JavaScript will read.
   */
  image: '/og-cover.jpg',
  locale: 'ru_RU',
} as const;

/** Copy for the pages that are not a project. */
export const PAGE_META = {
  projects: {
    title: SITE.title,
    description: SITE.description,
  },
  resume: {
    title: `Резюме — ${SITE.name}`,
    description:
      'Опыт, программы и нейросети, с которыми работает Анжела Лобанова: арт-дирекшн, AI-контент, брендинг и упаковка. Резюме доступно в PDF.',
  },
  notFound: {
    title: `Страница не найдена — ${SITE.name}`,
    description: SITE.description,
  },
} as const;

export interface PageMeta {
  readonly title: string;
  readonly description: string;
  /** Site-root-relative path or absolute URL. Resolved when written. */
  readonly image: string;
}

/**
 * What one project says about itself.
 *
 * The description is assembled from the project's own copy in the order a
 * person would read it — subtitle first, then the description lines — because
 * that is the summary the page already shows. Nothing is written twice.
 *
 * `seo` overrides every part of it, field by field, so a single project can
 * carry a hand-written description without opting out of the rest.
 */
export function projectMeta(project: Project): PageMeta {
  const summary = [project.subtitle, ...(project.descriptionLines ?? [])]
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ');

  return {
    title: project.seo?.title ?? `${project.title} — ${SITE.name}`,
    // Search engines cut a description around 160 characters; the join above is
    // usually shorter, and the site's own copy is better than a truncation of it.
    description: project.seo?.description ?? (summary || SITE.description),
    image: project.seo?.image?.src ?? project.heroImage.src,
  };
}
