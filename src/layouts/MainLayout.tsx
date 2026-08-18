import { useState } from 'react';
import { Outlet } from 'react-router';

import { IntroOverlay } from '@/components/IntroOverlay';
import { Navigation } from '@/components/Navigation';

/**
 * Whether the entrance has already played.
 *
 * Module-scoped, so it survives client-side navigation but resets on a genuine
 * page load. Read once, during the first render of the layout — which is also
 * the first render of the app — so it cannot be flipped by a later route
 * change.
 *
 * The entrance is only for someone arriving at the front door. A deep link
 * into a project should open that project, not a splash screen.
 */
let hasIntroPlayed = false;
const enteredAtRoot = window.location.pathname === '/';

/**
 * Shell shared by every page: the entrance, navigation, the routed outlet and
 * the footer landmark. Page-level chrome belongs here; page content does not.
 *
 * ---------------------------------------------------------------------------
 * WHY THE ENTRANCE LIVES HERE AND NOT ON THE HOME PAGE
 * ---------------------------------------------------------------------------
 * It sits *above* the outlet, so the redirect from `/` to `/projects` happens
 * underneath it without disturbing it. That is what removed the flicker: the
 * gallery mounts once, behind an overlay that is not torn down by the
 * navigation, and is fully laid out and largely decoded by the time the overlay
 * dissolves. There is no second mount, no lazy-chunk gap and no re-run of the
 * covers' fade-in.
 *
 * The Lenis smooth-scroll provider will wrap `<main>` here once motion work
 * begins — the library is installed but intentionally not wired up yet.
 */
export function MainLayout() {
  const [showIntro, setShowIntro] = useState(() => enteredAtRoot && !hasIntroPlayed);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only-focusable absolute top-4 left-4">
        Skip to content
      </a>

      <Navigation />

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      {/* Landmark only — it has no content yet, so it reserves no height. It
          used to carry `py-10`, which added 80px of nothing to the bottom of
          every page: enough to put a scrollbar under the Projects grid and to
          un-pin the résumé's sticky stage in its last frames. */}
      <footer className="layout-container" />

      {/* Last in the tree and on its own stacking level, so it covers the page
          it is introducing. Unmounted the moment it has finished — a completed
          overlay must not sit in the tree. */}
      {showIntro && (
        <IntroOverlay
          onIntroComplete={() => {
            hasIntroPlayed = true;
            setShowIntro(false);
          }}
        />
      )}
    </div>
  );
}
