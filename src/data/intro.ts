/**
 * Intro configuration — the single source of truth for the landing film, its
 * timings and its behaviour.
 *
 * `IntroOverlay` and `useIntroOverlay` contain **no literal timings**. Change
 * the pacing of the intro here and nowhere else.
 *
 * The intro is a logo gate and a cross-fade into the Projects Gallery. Nothing
 * else: no film, no narration, no typography, no statistic cards, no scroll
 * interaction.
 */

import { easingCss } from '@/styles/theme';
import type {
  IntroBehaviour,
  IntroConfig,
  IntroLogoPlacement,
  IntroTimings,
  VideoAsset,
} from '@/types';

/**
 * The landing film — **retired**.
 *
 * The startup sequence is now the logo screen and then the Projects Gallery,
 * with nothing in between: `null` here is what removes the film from it.
 *
 * `null` rather than a deleted constant, and the type keeps `VideoAsset`, so
 * this is one line to put back. `public/media/intro.mp4` and its poster are
 * left on disk untouched for the same reason — restoring the film is a value
 * change here, not a re-import.
 *
 * The gate itself is unaffected. It is the entrance to the site, not the film's
 * loading screen, so it still shows, still waits for the click, and still
 * dissolves — into the gallery instead of into a film.
 */
export const INTRO_VIDEO: VideoAsset | null = null;

/**
 * Intro pacing, in seconds.
 *
 * `safetyTimeoutSeconds` runs from the interaction, not from mount — the
 * overlay may sit on the logo screen for as long as the visitor likes.
 */
export const INTRO_TIMINGS: IntroTimings = {
  fadeInDurationSeconds: 0.8,
  /**
   * How long the mark holds before the site opens, in seconds.
   *
   * The sequence is **automatic**: nothing is clicked, and this timer is what
   * moves it on. One second, per Angela — the mark's own settle runs inside it
   * and the cross-fade follows, so the gallery is up well before two.
   */
  logoHoldSeconds: 1,
  /**
   * 0.45 s. The previous gate dissolved in 0.14 s because it was holding the
   * old film's own opening logo: the two compositions were pixel-identical, so
   * the fade only had to cover a hand-off, and any longer would have read as
   * lag. This film opens on her face instead, so the gate now has to dissolve
   * *between two different pictures*. At 0.14 s that reads as a cut; 0.45 s
   * reads as a dissolve, and the film is genuinely running underneath it.
   */
  logoFadeOutDurationSeconds: 0.45,
  /** A held beat on the last frame before the gallery arrives. Film only. */
  holdAfterVideoSeconds: 0.15,
  /** The cross-fade into the gallery. */
  fadeOutDurationSeconds: 0.9,
  /**
   * The film is 4.7 s and 2.3 MB with the moov atom at the front, so the first
   * frame is normally decoded within a few hundred milliseconds. 6 s is a long
   * way past that — it is a backstop, not a budget.
   */
  startTimeoutSeconds: 6,
  /** 4.7 s of film plus every fade is under 7 s; 15 s is the hard stop. */
  safetyTimeoutSeconds: 15,
};

export const INTRO_BEHAVIOUR: IntroBehaviour = {
  respectReducedMotion: true,
  skipOnEscape: true,
  autoCompleteOnEnd: true,
};

/**
 * Framing for the full-bleed film.
 *
 * Horizontally centred: on any viewport narrower than the source's 16:9 the
 * crop is horizontal, and the subject is centred in frame, so 50% keeps her
 * exactly centred.
 *
 * Vertically biased upward. The vertical component only bites on viewports
 * *wider* than 16:9, where the crop takes from the top and bottom. Her hair
 * runs to the very top of frame and her eyes sit at roughly 35% of the height,
 * so 35% keeps the face whole and takes the crop out of the empty black below.
 */
export const INTRO_VIDEO_OBJECT_POSITION = '50% 35%';

/**
 * Gate logo.
 *
 * `svgInkInset` is measured from `logo.svg` by rendering it to a canvas and
 * scanning the alpha: the mark fills only 67.3% × 58.8% of its own viewBox, and
 * the padding is uneven on both axes. Centring the `<img>` box would therefore
 * put the mark about 9 px right and 7 px high of true centre at 1440×900 —
 * small, but on a screen holding nothing else it is the only thing to look at.
 * The gate centres the ink and lets the box fall where it must.
 *
 * The width caps against both axes so the mark keeps its footprint on any
 * window shape. At 1440×900 both caps resolve to ~472 px, which is exactly the
 * size the logo has been all along — the landing screen is unchanged.
 */
export const INTRO_LOGO: IntroLogoPlacement = {
  width: 'min(32.8vw, 52.4vh)',
  svgInkInset: { x: 0.18276, y: 0.18644, width: 0.67328, height: 0.58838 },
};

/** Assembled configuration consumed by `useIntroOverlay` and `IntroOverlay`. */
export const INTRO_CONFIG: IntroConfig = {
  video: INTRO_VIDEO,
  timings: INTRO_TIMINGS,
  behaviour: INTRO_BEHAVIOUR,
  // Long, decelerating curves — "expensive, never playful".
  fadeOutEasing: easingCss.outExpo,
  fadeInEasing: easingCss.outQuart,
  // One step gentler than the overlay's own exit: the mark should melt away,
  // not snap.
  logoFadeOutEasing: easingCss.outQuart,
  videoObjectPosition: INTRO_VIDEO_OBJECT_POSITION,
  logo: INTRO_LOGO,
};
