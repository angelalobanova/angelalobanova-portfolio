import { useParams } from 'react-router';

import { ProjectCarousel } from '@/components/ProjectCarousel';
import { PAGE_META, projectMeta } from '@/data/meta';
import { PORTFOLIO_PROJECTS, portfolioIndexOf } from '@/data/portfolio';
import { usePageMeta } from '@/hooks/usePageMeta';

import NotFoundPage from './NotFoundPage';

/**
 * `/work/:slug` — one project, opened from the gallery.
 *
 * The project viewer is the composition Angela approved: the hero artwork, the
 * information column and the glass showcase. It is handed the whole portfolio
 * and told where to start, so previous/next between projects keeps working
 * exactly as before — what changed is how a visitor *arrives*, not what they
 * arrive at.
 *
 * An unknown slug renders the not-found page rather than the first project: a
 * stale link should say so, not silently show different work.
 *
 * The way back is the navigation's own «Проекты» pill, which turns into a
 * back-arrow on this route. There is no second ✕ over the artwork: it sat
 * beside that pill and did the same thing, which read as a stray control.
 *
 * Returning is a client-side navigation, so the gallery is re-rendered rather
 * than reloaded and `useScrollRestoration` puts the visitor back exactly where
 * they left off.
 */
export default function ProjectPage() {
  const { slug } = useParams<'slug'>();
  const index = slug === undefined ? -1 : portfolioIndexOf(slug);
  const project = index === -1 ? undefined : PORTFOLIO_PROJECTS[index];

  /**
   * Named before the early return, because a hook cannot be called
   * conditionally — and because a stale link should say *that* in the tab, not
   * carry the title of whichever page was open before it.
   *
   * ⚠️ This is the project the URL asks for, not the one the carousel is
   * showing. Paging with the arrows changes the artwork without changing the
   * route, so the tab keeps the name of the project that was opened. That
   * matches what the address bar says, which is what a bookmark or a shared
   * link would reproduce.
   */
  usePageMeta(project ? projectMeta(project) : PAGE_META.notFound);

  if (index === -1) return <NotFoundPage />;

  return <ProjectCarousel projects={PORTFOLIO_PROJECTS} initialIndex={index} />;
}
