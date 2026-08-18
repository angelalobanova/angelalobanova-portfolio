/**
 * Read API for the project collection.
 *
 * `projects.ts` holds content; this module holds every way of reading it.
 * Components must not filter, sort or search the raw array themselves — that is
 * how two surfaces end up disagreeing about what "featured" means.
 *
 * Every function is pure and synchronous. Nothing here touches React.
 */

import type { Category, Project, ProjectSortKey, Technology } from '@/types';

import { type CategoryId } from './categories';
import { type ClientId } from './clients';
import { PROJECTS } from './projects';
import { type TechnologyId } from './technologies';

/* -------------------------------------------------------------------------- */
/* Base collections                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Projects visible to visitors, in display order.
 *
 * **This is the default collection for every public surface.** Draft and
 * archived work is excluded here, once, so no component has to remember to.
 */
export const publishedProjects: readonly Project[] = PROJECTS.filter(
  (project) => project.status === 'published',
);

/** Published projects promoted to the Home page, in display order. */
export const featuredProjects: readonly Project[] = publishedProjects.filter(
  (project) => project.featured,
);

/* -------------------------------------------------------------------------- */
/* Lookups                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Index by slug, built once at module load.
 *
 * The Fullscreen Project Viewer resolves a route param on every navigation; an
 * O(1) map keeps that off the critical path of a page transition.
 */
const projectsBySlug = new Map<string, Project>(
  PROJECTS.map((project) => [project.slug, project]),
);

/** Resolves a route param. Returns `undefined` for an unknown slug. */
export function getProjectBySlug(slug: string): Project | undefined {
  return projectsBySlug.get(slug);
}

/** Resolves a stable id. Prefer `getProjectBySlug` for routing. */
export function getProjectById(id: string): Project | undefined {
  return PROJECTS.find((project) => project.id === id);
}

/* -------------------------------------------------------------------------- */
/* Viewer navigation                                                           */
/* -------------------------------------------------------------------------- */

/** Neighbouring projects, for the viewer's previous/next controls. */
export interface AdjacentProjects {
  readonly previous: Project | undefined;
  readonly next: Project | undefined;
}

/**
 * The projects either side of `slug` within `collection`.
 *
 * Wraps around, so the viewer can be navigated endlessly in one direction. Both
 * fields are `undefined` when the slug is not in the collection, and both point
 * at the same single entry when the collection has length 1.
 */
export function getAdjacentProjects(
  slug: string,
  collection: readonly Project[] = publishedProjects,
): AdjacentProjects {
  const index = collection.findIndex((project) => project.slug === slug);

  if (index === -1) {
    return { previous: undefined, next: undefined };
  }

  const lastIndex = collection.length - 1;

  return {
    previous: collection[index === 0 ? lastIndex : index - 1],
    next: collection[index === lastIndex ? 0 : index + 1],
  };
}

/* -------------------------------------------------------------------------- */
/* Filtering                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Gallery filter criteria. Every field is optional; omitted fields do not
 * constrain the result. Ids are typed against the registries, so an unknown
 * value is a compile error rather than a silently empty gallery.
 */
export interface ProjectFilter {
  readonly categoryId?: CategoryId;
  readonly clientId?: ClientId;
  readonly technologyId?: TechnologyId;
  readonly year?: number;
  /** When true, restricts to featured work. `false` and omitted are equivalent. */
  readonly featuredOnly?: boolean;
  /** Free-text term, matched as for {@link searchProjects}. */
  readonly query?: string;
}

/**
 * Applies every provided criterion (logical AND), preserving display order.
 *
 * @param filter Criteria to apply. An empty object returns the collection as-is.
 * @param collection Defaults to published projects.
 */
export function filterProjects(
  filter: ProjectFilter,
  collection: readonly Project[] = publishedProjects,
): readonly Project[] {
  const query = filter.query?.trim().toLowerCase();

  return collection.filter((project) => {
    if (filter.categoryId && project.category.id !== filter.categoryId) return false;
    if (filter.clientId && project.client.id !== filter.clientId) return false;
    if (filter.year !== undefined && project.year !== filter.year) return false;
    if (filter.featuredOnly && !project.featured) return false;

    if (
      filter.technologyId &&
      !project.technologies.some((tech) => tech.id === filter.technologyId)
    ) {
      return false;
    }

    if (query && !haystackFor(project).includes(query)) return false;

    return true;
  });
}

/** Published projects in a given category, in display order. */
export function getProjectsByCategory(
  categoryId: CategoryId,
  collection: readonly Project[] = publishedProjects,
): readonly Project[] {
  return collection.filter((project) => project.category.id === categoryId);
}

/* -------------------------------------------------------------------------- */
/* Search                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Lower-cased searchable text per project, built lazily and memoised.
 *
 * Rebuilding the haystack on every keystroke would be wasteful; a `Map` keyed
 * by project id means each project is flattened at most once per session.
 */
const haystackCache = new Map<string, string>();

function haystackFor(project: Project): string {
  const cached = haystackCache.get(project.id);
  if (cached !== undefined) return cached;

  const haystack = [
    project.title,
    project.subtitle,
    project.client.name,
    project.category.label,
    project.role,
    project.shortDescription,
    project.longDescription,
    String(project.year),
    ...project.technologies.map((tech) => tech.label),
    ...(project.keywords ?? []),
  ]
    .join(' ')
    .toLowerCase();

  haystackCache.set(project.id, haystack);
  return haystack;
}

/**
 * Case-insensitive substring search across title, subtitle, client, category,
 * role, descriptions, year, technologies and keywords.
 *
 * A blank query returns the whole collection rather than nothing, which is what
 * a cleared search field should show.
 */
export function searchProjects(
  query: string,
  collection: readonly Project[] = publishedProjects,
): readonly Project[] {
  const term = query.trim().toLowerCase();
  if (!term) return collection;

  return collection.filter((project) => haystackFor(project).includes(term));
}

/* -------------------------------------------------------------------------- */
/* Sorting                                                                     */
/* -------------------------------------------------------------------------- */

/** Returns a new sorted array; never mutates the input. */
export function sortProjects(
  collection: readonly Project[],
  key: ProjectSortKey = 'order',
): readonly Project[] {
  const sorted = [...collection];

  switch (key) {
    case 'order':
      return sorted.sort((a, b) => a.order - b.order);
    case 'year-desc':
      return sorted.sort((a, b) => b.year - a.year || a.order - b.order);
    case 'year-asc':
      return sorted.sort((a, b) => a.year - b.year || a.order - b.order);
    case 'title':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
  }
}

/* -------------------------------------------------------------------------- */
/* Facets — for building filter controls from real data                        */
/* -------------------------------------------------------------------------- */

/**
 * Categories that actually have published work, in display order.
 *
 * Prefer this over the full `CATEGORY_LIST` when rendering filters: an option
 * that yields zero results is a dead end for the visitor.
 */
export function getUsedCategories(
  collection: readonly Project[] = publishedProjects,
): readonly Category[] {
  const seen = new Map<string, Category>();

  for (const project of collection) {
    seen.set(project.category.id, project.category);
  }

  return [...seen.values()].sort((a, b) => a.order - b.order);
}

/** Technologies that appear on at least one project in `collection`. */
export function getUsedTechnologies(
  collection: readonly Project[] = publishedProjects,
): readonly Technology[] {
  const seen = new Map<string, Technology>();

  for (const project of collection) {
    for (const tech of project.technologies) {
      seen.set(tech.id, tech);
    }
  }

  return [...seen.values()];
}

/** Distinct years present in `collection`, most recent first. */
export function getUsedYears(
  collection: readonly Project[] = publishedProjects,
): readonly number[] {
  return [...new Set(collection.map((project) => project.year))].sort((a, b) => b - a);
}

/** Total count of published projects — for a gallery counter such as "01 / 12". */
export function getProjectCount(
  collection: readonly Project[] = publishedProjects,
): number {
  return collection.length;
}
