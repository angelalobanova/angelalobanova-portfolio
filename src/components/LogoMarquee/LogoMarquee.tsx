import { CLIENT_LOGOS } from '@/data/clientLogos';

/**
 * The client marks, running right to left along the foot of the screen.
 *
 * ---------------------------------------------------------------------------
 * HOW THE LOOP IS SEAMLESS
 * ---------------------------------------------------------------------------
 * The list is rendered **twice** inside one track, and the track travels
 * exactly -50% of its own width. At the end of the cycle the second copy is
 * sitting precisely where the first started, so the animation restarts on an
 * identical frame — there is no jump, and no JavaScript is involved in hiding
 * one. The second copy is `aria-hidden`, so assistive tech hears the marks once.
 *
 * Movement is a CSS `transform` on a single element: one composited layer,
 * linear, and it costs nothing per frame. It is stilled entirely under
 * `prefers-reduced-motion`.
 *
 * The edges fade into the page rather than being cut, so a mark leaves the
 * screen instead of vanishing at a hard boundary.
 *
 * ⚠️ Every mark is currently a plain white block — see `data/clients.ts`.
 * Giving an entry a `src` swaps in the image with no other change.
 */
export function LogoMarquee() {
  return (
    <div
      aria-label="Клиенты"
      className="pointer-events-none w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div className="marquee-track" style={{ ['--marquee-duration' as string]: '38s' }}>
        {[false, true].map((isClone) => (
          <ul
            key={isClone ? 'clone' : 'original'}
            aria-hidden={isClone || undefined}
            className="flex shrink-0 items-center gap-[clamp(2rem,4vw,4rem)] pr-[clamp(2rem,4vw,4rem)]"
          >
            {CLIENT_LOGOS.map((logo) => (
              <li key={logo.id} className="shrink-0">
                {logo.src === null ? (
                  // Placeholder: a plain white block at the mark's size. No
                  // label — the row is marks, not company names.
                  <div
                    role="img"
                    aria-label={isClone ? undefined : logo.name}
                    className="h-[clamp(1.5rem,2.2vw,2.25rem)] w-[clamp(5rem,7.5vw,7rem)] rounded-[0.25rem] bg-white/90"
                  />
                ) : (
                  <img
                    src={logo.src}
                    alt={isClone ? '' : logo.name}
                    className="h-[clamp(1.5rem,2.2vw,2.25rem)] w-auto object-contain"
                  />
                )}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
