/**
 * Public surface of the data layer.
 *
 * Every component reads content from here. If a surface needs content that this
 * barrel does not expose, add it to the data layer — never inline it in a
 * component.
 */

export {
  CATEGORIES,
  CATEGORY_LIST,
  type CategoryId,
  type CategoryKey,
} from './categories';
export { CLIENT_LIST, type ClientId, type ClientKey, CLIENTS } from './clients';
export {
  INTRO_BEHAVIOUR,
  INTRO_CONFIG,
  INTRO_LOGO,
  INTRO_TIMINGS,
  INTRO_VIDEO,
} from './intro';
export { NAV_LINKS } from './navigation';
export { PROJECTS } from './projects';
export {
  type AdjacentProjects,
  featuredProjects,
  filterProjects,
  getAdjacentProjects,
  getProjectById,
  getProjectBySlug,
  getProjectCount,
  getProjectsByCategory,
  getUsedCategories,
  getUsedTechnologies,
  getUsedYears,
  type ProjectFilter,
  publishedProjects,
  searchProjects,
  sortProjects,
} from './queries';
export { SITE, SOCIAL_LINKS } from './site';
export {
  TECHNOLOGIES,
  TECHNOLOGY_LIST,
  type TechnologyId,
  type TechnologyKey,
} from './technologies';
