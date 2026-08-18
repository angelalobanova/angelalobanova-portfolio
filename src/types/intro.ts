/**
 * Intro overlay contract.
 *
 * The overlay is a small state machine with one media element attached.
 * Modelling it as an explicit phase sequence (rather than a handful of booleans)
 * is what keeps the gate, the film and the hand-off to the gallery from leaking
 * into one another.
 *
 * The intro is deliberately narrow: a logo gate, a short film that plays once,
 * and a cross-fade into the gallery. It carries no typography, no statistics,
 * no narration and no scroll interaction.
 */

import type { VideoAsset } from './media';

/**
 * Lifecycle of the overlay, in order.
 *
 * - `awaiting-interaction` — black screen with the logo. Nothing plays; the
 *                   film buffers in the background.
 * - `starting`    — the visitor has clicked and `play()` has been called from
 *                   inside that gesture, but the decoder has not yet produced a
 *                   frame. The logo holds, so the film is never revealed as a
 *                   frozen still.
 * - `playing`     — frames are rendering. The logo dissolves and `onIntroStart`
 *                   has fired.
 * - `fading-out`  — the film has ended and the overlay is dissolving. The
 *                   gallery mounts underneath during this window, which is what
 *                   makes the exit a cross-fade rather than a cut through black.
 * - `complete`    — finished. `onIntroComplete` has fired and the overlay
 *                   unmounts.
 *
 * A bypassed intro (disabled, no video, or reduced motion) begins at `complete`;
 * the decision is made during the first render rather than in an effect, so
 * there is no flash of an overlay that was never going to play.
 *
 * The phase is published on the root element as `data-intro-phase`, so CSS and
 * GSAP can target a phase without needing React state.
 */
export type IntroPhase =
  'awaiting-interaction' | 'starting' | 'playing' | 'fading-out' | 'complete';

/**
 * Every duration the overlay depends on, in **seconds**.
 *
 * Seconds — not milliseconds — to match `styles/theme.ts` and the `currentTime`
 * of a media element. Convert with `secondsToMs()` at the point of use.
 *
 * No component may contain a timing literal. This is the only place they live.
 */
export interface IntroTimings {
  /** Length of the fade-in that reveals the overlay on load. */
  readonly fadeInDurationSeconds: number;
  /** How long the logo holds before the site opens, unattended. */
  readonly logoHoldSeconds: number;
  /** Length of the logo's dissolve once the film starts rendering. */
  readonly logoFadeOutDurationSeconds: number;
  /** Pause between the film ending and the exit beginning. */
  readonly holdAfterVideoSeconds: number;
  /** Length of the cross-fade into the gallery. */
  readonly fadeOutDurationSeconds: number;
  /**
   * Ceiling on how long `starting` may last — how long the gate will wait for
   * the first decoded frame before giving up and exiting. Protects a visitor on
   * a slow connection from an indefinite logo screen.
   */
  readonly startTimeoutSeconds: number;
  /**
   * Hard ceiling on the whole intro, measured from the interaction — **not**
   * from mount, since the overlay may legitimately wait on the visitor
   * indefinitely.
   *
   * A stalled asset must never trap a visitor on a black screen, so the overlay
   * force-exits at this point regardless of playback state.
   */
  readonly safetyTimeoutSeconds: number;
}

/**
 * Behavioural settings, separate from timings so the two can be reasoned about
 * independently.
 */
export interface IntroBehaviour {
  /**
   * Skip the intro entirely for visitors who ask for reduced motion. A
   * full-screen autoplaying film is exactly what that preference is about.
   */
  readonly respectReducedMotion: boolean;
  /** Allow Escape to dismiss. Accessibility requirement — keep enabled. */
  readonly skipOnEscape: boolean;
  /** Begin the exit automatically when the film reaches its end. */
  readonly autoCompleteOnEnd: boolean;
}

/** A rectangle, in the coordinate space named by whatever holds it. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * How the gate logo is sized and centred.
 *
 * The logo is the only thing on the landing screen, so it has to be centred on
 * its *ink*, not on its image box — the SVG's viewBox carries uneven padding,
 * and centring the box would leave the mark visibly off-centre.
 */
export interface IntroLogoPlacement {
  /**
   * CSS width of the logo's `<img>` box. Expressed against the viewport so the
   * mark holds its proportion of the screen at every window shape.
   */
  readonly width: string;
  /**
   * Where the SVG's ink sits inside its own box, as fractions of that box.
   * Measured from the file, not estimated.
   */
  readonly svgInkInset: Rect;
}

/** Complete intro configuration. Assembled once in `data/intro.ts`. */
export interface IntroConfig {
  /** `null` disables the intro; consumers must handle that. */
  readonly video: VideoAsset | null;
  readonly timings: IntroTimings;
  readonly behaviour: IntroBehaviour;
  /**
   * CSS easing for the built-in fades. Drawn from the shared motion vocabulary
   * in `styles/theme.ts` so the intro moves like everything else on the site.
   */
  readonly fadeOutEasing: string;
  readonly fadeInEasing: string;
  /** Easing for the logo's dissolve specifically. */
  readonly logoFadeOutEasing: string;
  /**
   * CSS `object-position` for the film.
   *
   * The video fills the viewport with `object-cover`, so on any viewport whose
   * aspect ratio differs from the source's 16:9 something is cropped. This
   * decides what survives. Vertical bias only bites on viewports *wider* than
   * the source, where the crop takes from the top and bottom; on anything
   * narrower the crop is horizontal and the vertical component is inert.
   */
  readonly videoObjectPosition: string;
  readonly logo: IntroLogoPlacement;
}

/**
 * How the exit is rendered.
 *
 * - `css`      — the overlay fades itself, using `timings.fadeOutDurationSeconds`.
 * - `external` — the overlay manages phase and timing but paints no opacity of
 *                its own, leaving the visuals to a GSAP timeline.
 */
export type IntroFadeStrategy = 'css' | 'external';
