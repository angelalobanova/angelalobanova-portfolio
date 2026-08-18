import { NavLink, useMatch } from 'react-router';

// Imported from the module directly, not the `@/data` barrel: the barrel also
// re-exports the project collection, whose module-level initialisation defeats
// tree-shaking and would pull all project content into the entry chunk.
import { ContactRail } from '@/components/ContactRail';
import { CONTACT_LINKS } from '@/data/contact';
import { NAV_LINKS } from '@/data/navigation';
import { ROUTES } from '@/routes/paths';
import { CONTROL, CONTROL_ARROW, CONTROL_ARROW_BACK } from '@/styles/controls';
import { PAGE_INSET } from '@/styles/layout';
import { cn } from '@/utils';

/**
 * Chevron matching the showcase's "Открыть проект" button, one size down.
 *
 * Drawn inline rather than imported so the two controls cannot drift apart —
 * same 24-unit viewBox, same stroke weight, same round caps.
 */
function ArrowIcon({ back = false }: { readonly back?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={back ? CONTROL_ARROW_BACK : CONTROL_ARROW}
    >
      <path d={back ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
    </svg>
  );
}

/**
 * Primary site navigation.
 *
 * ---------------------------------------------------------------------------
 * ONE SYSTEM, TWO SCALES
 * ---------------------------------------------------------------------------
 * The links are literally the same control as «Открыть проект»: both import
 * `CONTROL` from `styles/controls`, so the frosted fill, the border, the pill,
 * the type size, the padding, the shadow, the hover, the press and the arrow's
 * step are one set of values, not two that resemble each other. Only the label
 * and the destination differ.
 *
 * ---------------------------------------------------------------------------
 * THE RAIL DOES NOT MOVE
 * ---------------------------------------------------------------------------
 * One layout on every route: the links top right, at the same inset. Opening a
 * project does not rearrange it — «Проекты» simply becomes «← ПРОЕКТЫ» in the
 * slot it already occupied.
 *
 * The header also carries its own `view-transition-name` (see `base.css`), so
 * during a route cross-fade it is captured as its own element and animates from
 * its old box to its new one. The boxes are identical, so it holds still while
 * the page changes underneath it.
 *
 * The row carries the mark and the contact buttons hard left, and the links
 * hard right: `[mark] [phone] [telegram] [instagram] [email] … [Проекты]
 * [Резюме] [Контакты]`. Both ends sit on `PAGE_INSET`, the same inset the
 * page's own content uses, so the mark starts on the left edge of the first
 * column and «Контакты» ends on the right edge of the last. One value, imported
 * by everything that needs it — there is no per-page positioning to keep in
 * step.
 *
 * The contact buttons used to be a vertical rail down the side of a project;
 * nothing about them changed in the move.
 *
 * There is no plate behind any of it. The pills are the chrome.
 */
export function Navigation() {
  const onProject = useMatch(ROUTES.project) !== null;

  return (
    // No plate behind the rail: the links sit straight over the page, as they
    // always did. The pills are the only chrome.
    <header data-site-nav className="fixed inset-x-0 top-0 z-[var(--z-navigation)]">
      {/* A scrim under the rail, on phones only.
          ------------------------------------------------------------------
          On desktop every page composes itself around the rail — the project
          panel measures the nav and parks below it, the résumé's screens are
          positioned clear of it — so the pills sit over black and need nothing
          behind them. A phone page is an ordinary scroll: «Adobe After Effects»
          and «Проекты» were measured occupying the same 40 pixels, one legible
          through the other. This is the quietest thing that stops it — a
          gradient to the page's own black, no plate, no border, and it fades
          out before the content does. `md:hidden`, so above the breakpoint it
          does not exist. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%+2rem)] bg-gradient-to-b from-black via-black/85 to-transparent md:hidden"
      />

      <nav
        aria-label="Primary"
        // `PAGE_INSET` is the Projects grid's own inset, imported rather than
        // copied, so «Контакты» and the fifth column share one right edge at
        // every viewport and cannot drift apart.
        //
        // The inset is the same on every route: nothing about the rail should
        // change when a project opens.
        className={cn(PAGE_INSET, 'flex items-center justify-between gap-6 py-6')}
      >
        {/* Mark and contact buttons, in the same row as the links and on the
            same centre line — one header, not a menu plus a side panel.

            Hidden below `md`. Measured on a 390px screen the row is four 44px
            buttons plus the mark, and the three links are 401px on their own:
            together they are half again the width of the viewport, and it was
            the links that lost — «Резюме» and «Контакты» sat entirely off the
            right edge, unreachable. The contact buttons are the half that can
            go: every one of them appears again on the résumé's last screen,
            while the links appear nowhere else. */}
        <div className="hidden md:contents">
          <ContactRail links={CONTACT_LINKS} />
        </div>

        {/* Measured by the project overlay, which parks itself clear of this
            rail. The <ul> and not the <header>: the header carries the vertical
            padding, so its box bottom would overstate the clearance. */}
        {/* Below `md` the row is the links alone, at a tighter gap and with the
            chevrons dropped — see the pill's own mobile classes. That brings
            401px down to something a 375px screen can hold, and every link
            keeps a 44px touch target. From `md` up nothing here applies. */}
        <ul
          data-primary-nav
          className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end md:gap-4"
        >
          {NAV_LINKS.map((link) => {
            // On a project the first pill turns around: same slot, same size,
            // same styling — it now points back to the grid, so the way back
            // appears exactly where the way forward was and nothing slides.
            const isBack = onProject && link.to === ROUTES.projects;

            return (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === ROUTES.home}
                  viewTransition
                  className={({ isActive }) =>
                    cn(
                      CONTROL,
                      // Nothing is added: the navigation *is* «Открыть
                      // проект», down to the type size and the padding. Only
                      // the label and the destination differ.
                      //
                      // Below `md` the padding and gap tighten so three pills
                      // fit a 375px screen, and `min-h-11` (44px) holds the
                      // touch target while the type steps down.
                      //
                      // `max-md:` rather than a mobile base with `md:`
                      // overrides: this way the rule only exists inside the
                      // phone's media query, so above 768px the pill is
                      // literally the `CONTROL` string and nothing here can
                      // change it. The padding is re-stated as `pr`/`pl` rather
                      // than `px` so it overrides `CONTROL`'s own physical
                      // properties instead of racing them in the cascade.
                      'max-md:min-h-11 max-md:gap-1.5 max-md:pr-[0.85em] max-md:pl-[0.85em] max-md:text-[0.8125rem]',
                      isBack && 'flex-row-reverse pr-[1.35em] pl-[1em]',
                      // The current page carries the hover-level border so it
                      // reads as selected without introducing a second
                      // treatment.
                      isActive && !isBack && 'border-white/40',
                    )
                  }
                >
                  <span>{link.label}</span>
                  {/* The chevron is decoration on a pill this size, and it is
                      the 14px that stops three of them fitting. Hidden below
                      `md`; unchanged above it. */}
                  <span className="hidden md:contents">
                    <ArrowIcon back={isBack} />
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
