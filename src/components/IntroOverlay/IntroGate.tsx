import logoUrl from '@/assets/images/logo.svg';
import { SITE } from '@/data/site';
import type { IntroLogoPlacement } from '@/types';
import { secondsToCssDuration } from '@/utils/time';

export interface IntroGateProps {
  /** When false, the gate fades away. It stays mounted until the fade ends. */
  readonly isVisible: boolean;
  readonly fadeOutDurationSeconds: number;
  readonly fadeOutEasing: string;

  /** How the mark is sized and where its ink sits inside the SVG box. */
  readonly logo: IntroLogoPlacement;
}

/**
 * The landing screen: pure black, the logo, nothing else.
 *
 * ---------------------------------------------------------------------------
 * THE MARK IS NOT A CONTROL
 * ---------------------------------------------------------------------------
 * It used to be a `<button>` that had to be clicked to get into the site. It is
 * now a picture: the sequence runs on a timer and moves on by itself, so there
 * is nothing to press, nothing to find, and no way to be left waiting on it.
 * Rendering it as a button again would put a control on screen that does
 * nothing — worse than none at all.
 *
 * ---------------------------------------------------------------------------
 * WHY THE LOGO IS OFFSET RATHER THAN SIMPLY CENTRED
 * ---------------------------------------------------------------------------
 * The SVG's viewBox carries uneven padding: the ink occupies x 0.183–0.856 and
 * y 0.186–0.775 of the box. Centring the `<img>` therefore centres the *box*
 * and leaves the mark about 9 px right and 7 px high of true centre at
 * 1440×900. On a screen holding a single element that is the only relationship
 * there is, so the gate centres the ink instead and lets the box sit wherever
 * that puts it.
 *
 * The correction is expressed as a percentage of the element's own size, so it
 * scales with the logo and needs no measurement at runtime — no resize
 * listener, no layout read, nothing per frame.
 *
 * The mark is drawn at full opacity, with deliberately no hover treatment: it
 * is the only thing on screen, and moving it on hover would be exactly the
 * "playful" this site is not.
 */
export function IntroGate({
  isVisible,
  fadeOutDurationSeconds,
  fadeOutEasing,
  logo,
}: IntroGateProps) {
  const { svgInkInset: inset } = logo;

  // Distance from the box centre to the ink centre, as a fraction of the box.
  // Negated, because the box moves the opposite way to put the ink on centre.
  const inkOffsetX = 0.5 - (inset.x + inset.width / 2);
  const inkOffsetY = 0.5 - (inset.y + inset.height / 2);

  return (
    <div
      // Opaque, not transparent. The film sits underneath already playing;
      // this black is what hides it until the dissolve.
      className="absolute inset-0 grid place-items-center bg-black"
      style={{
        opacity: isVisible ? 1 : 0,
        transition: `opacity ${secondsToCssDuration(fadeOutDurationSeconds)} ${fadeOutEasing}`,
        // Never intercepts anything: it is a picture, and the gallery is
        // already alive underneath it during the dissolve.
        pointerEvents: 'none',
        willChange: isVisible ? undefined : 'opacity',
      }}
    >
      <div
        style={{
          width: logo.width,
          transform: `translate(${String(inkOffsetX * 100)}%, ${String(inkOffsetY * 100)}%)`,
          // A settle over the hold, so the mark is alive rather than parked.
          // Twice the gate's own fade, which fits inside the one-second hold
          // and finishes before the dissolve starts. Opacity and scale only —
          // both composited.
          animation: `intro-logo ${secondsToCssDuration(fadeOutDurationSeconds * 2)} cubic-bezier(0.16,1,0.3,1) both`,
        }}
      >
        <img
          src={logoUrl}
          alt={`${SITE.name} logo`}
          // `max-w-none` overrides the global `img { max-width: 100% }`, which
          // would otherwise fight the explicit width set above.
          className="block h-auto w-full max-w-none"
          draggable={false}
        />
      </div>
    </div>
  );
}
