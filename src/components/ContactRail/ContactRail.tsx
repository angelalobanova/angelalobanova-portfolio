import gsap from 'gsap';
import { useEffect, useRef } from 'react';

import logoUrl from '@/assets/images/logo.svg';
import type { ContactLink } from '@/types';

import { CONTACT_GLYPHS } from './contactGlyphs';

export interface ContactRailProps {
  readonly links: readonly ContactLink[];
}

const REVEAL_DURATION_SECONDS = 0.5;
const REVEAL_STAGGER_SECONDS = 0.09;
const REVEAL_RISE_PX = 14;
const REVEAL_FROM_SCALE = 0.9;

/**
 * The contact rail: the mark, then four circular buttons, in one horizontal
 * row.
 *
 * It lives in the site header, on the same line as «Проекты / Резюме /
 * Контакты», so the top of every page is a single navigation row rather than a
 * menu with a separate panel down the side. It used to be a vertical column
 * pinned to the left of the project view; nothing about the buttons changed in
 * the move — same size, same border, same hover, same links.
 *
 * Icon-only by design: the accessible name lives on the link, so screen readers
 * get "Instagram" without a visible label competing with the artwork.
 *
 * Entrance is a single staggered GSAP tween — the buttons are a set, and one
 * tween keeps them in step better than four schedules. Only `opacity` and
 * `transform` animate; the hover treatment is pure CSS.
 */
export function ContactRail({ links }: ContactRailProps) {
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const items = itemRefs.current.filter((item) => item !== null);
    if (items.length === 0) return;

    const tween = gsap.fromTo(
      items,
      // Rises into place, which reads the same whichever way the row runs.
      { opacity: 0, y: REVEAL_RISE_PX, scale: REVEAL_FROM_SCALE },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: REVEAL_DURATION_SECONDS,
        ease: 'power3.out',
        stagger: REVEAL_STAGGER_SECONDS,
        // Released once landed, so no button holds a compositor layer.
        clearProps: 'willChange',
      },
    );

    return () => {
      tween.kill();
    };
  }, [links]);

  return (
    <nav aria-label="Contact" className="flex items-center gap-[0.875rem]">
      {/* The mark leads the row, on the buttons' own centre line. Sized by
          width so it keeps its proportions; no background, border or effect of
          any kind. */}
      <div className="mr-[0.5rem] flex w-[2.75rem] shrink-0 justify-center">
        <img
          src={logoUrl}
          alt=""
          aria-hidden="true"
          // `shrink-0` so the flex parent cannot squeeze it back to the
          // column width; it overflows the 44px wrapper symmetrically, which
          // keeps it centred on the column without affecting layout.
          // `max-w-none` overrides the global `img { max-width: 100% }` reset in
          // `base.css`, which would otherwise clamp the mark to the 44px
          // wrapper. `shrink-0` stops flex squeezing it back.
          className="block w-[2.75rem] max-w-none shrink-0"
        />
      </div>

      <ul className="flex items-center gap-[0.875rem]">
        {links.map((link, index) => {
          const Icon = CONTACT_GLYPHS[link.icon];

          return (
            <li
              key={link.id}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              style={{ opacity: 0 }}
            >
              <a
                href={link.href}
                aria-label={link.label}
                {...(link.external
                  ? { target: '_blank', rel: 'noreferrer noopener' }
                  : {})}
                // `scale` is listed explicitly in the transition: Tailwind v4
                // emits it as an independent property, which
                // `transition-property: transform` does not cover.
                className="pointer-events-auto grid size-[2.75rem] place-items-center rounded-full border border-white/20 bg-white/[0.03] text-content backdrop-blur-sm transition-[scale,background-color,border-color,box-shadow] duration-300 ease-out hover:scale-[1.05] hover:border-white/40 hover:bg-white/[0.09] hover:shadow-[0_0_18px_rgba(255,255,255,0.12)]"
              >
                <Icon size={20} strokeWidth={1.5} />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
