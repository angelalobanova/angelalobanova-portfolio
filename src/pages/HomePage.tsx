import { Navigate } from 'react-router';

import { ROUTES } from '@/routes/paths';

/**
 * `/` — the entrance, and nothing else.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS PAGE NO LONGER RENDERS THE GALLERY
 * ---------------------------------------------------------------------------
 * It used to render the intro film *and* a copy of the Projects Gallery, then
 * navigate to `/projects` once the overlay had gone. That produced a flicker,
 * and the flicker was not a fade problem — it was two mounts. The gallery came
 * up here, the route then swapped, and `ProjectsPage` mounted a *second*,
 * different instance of the same component: every card was new, every cover's
 * `isLoaded` was back to `false`, and the whole grid blanked and re-faded in
 * front of the visitor.
 *
 * So the redirect happens *first*, before anything is drawn. `ProjectsPage`
 * mounts once, under the overlay, and stays mounted. The splash itself lives in
 * `MainLayout`, above the outlet, so it survives this navigation instead of
 * being torn down by it.
 *
 * `replace`, so Back leaves the site rather than returning to an entrance that
 * has already played.
 */
export default function HomePage() {
  return <Navigate to={ROUTES.projects} replace />;
}
