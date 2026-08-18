import { ProjectsGallery } from '@/components/ProjectsGallery';
import { PAGE_META, SITE } from '@/data/meta';
import { PORTFOLIO_PROJECTS } from '@/data/portfolio';
import { usePageMeta } from '@/hooks/usePageMeta';

/**
 * `/projects` — the Projects Gallery.
 *
 * The page supplies the collection and nothing else. Every card, every row and
 * the number of rows come from the data, so a new project reaches this screen
 * without either this file or the gallery being edited.
 *
 * Scroll restoration is on here and only here: this is the surface a visitor
 * returns *to* after opening a project.
 */
export default function ProjectsPage() {
  // The gallery is where `/` lands, so this is the site's own page: it carries
  // the site title rather than a section title.
  usePageMeta({ ...PAGE_META.projects, image: SITE.image });

  return <ProjectsGallery projects={PORTFOLIO_PROJECTS} restoreScroll />;
}
