import { lazy, Suspense } from 'react';
import { createBrowserRouter, redirect } from 'react-router';

import { MainLayout } from '@/layouts';
import HomePage from '@/pages/HomePage';
import ProjectsPage from '@/pages/ProjectsPage';

import { ROUTES } from './paths';

/**
 * Home and Projects are bundled eagerly. `/` redirects straight to `/projects`,
 * so the gallery is the landing view for nearly every visitor — splitting it
 * would put a lazy-chunk gap in the middle of the entrance, which is a blank
 * frame exactly where the splash is dissolving. Secondary routes are still
 * split and fetched on navigation.
 */
const ProjectPage = lazy(() => import('@/pages/ProjectPage'));
const ResumePage = lazy(() => import('@/pages/ResumePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

/** Fallback for a pending lazy chunk. Empty by design — a spinner would flash. */
function RouteFallback() {
  return null;
}

function lazyRoute(Component: React.ComponentType) {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Component />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ROUTES.projects, element: <ProjectsPage /> },
      { path: ROUTES.project, element: lazyRoute(ProjectPage) },
      { path: ROUTES.resume, element: lazyRoute(ResumePage) },
      /**
       * `/about` was a route with an empty component behind it — a public page
       * that rendered the header and nothing else. Nothing on the site linked
       * to it and `components/About/` holds only a `.gitkeep`, so there was no
       * composition waiting to be restored.
       *
       * It redirects rather than 404s because the page it was reaching for
       * exists: the résumé *is* the about page here — who she is, what she
       * works with, where she has worked, how to reach her. A `loader`
       * redirect happens before anything renders, so there is no empty frame.
       */
      { path: ROUTES.about, loader: () => redirect(ROUTES.resume) },
      { path: ROUTES.notFound, element: lazyRoute(NotFoundPage) },
    ],
  },
]);
