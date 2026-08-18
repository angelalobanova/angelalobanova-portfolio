/**
 * TypeScript mirror of the design tokens in `theme.css`.
 *
 * GSAP and Framer Motion animate raw values, not Tailwind utilities, so the
 * subset of tokens that motion code needs is duplicated here.
 *
 * Keep in sync with `theme.css`. Durations are expressed in **seconds** because
 * that is what both animation libraries expect; the CSS side uses ms.
 */

export const easing = {
  outExpo: [0.16, 1, 0.3, 1],
  inOutExpo: [0.87, 0, 0.13, 1],
  outQuart: [0.25, 1, 0.5, 1],
  /** Equivalent to GSAP's `power2.out` — its power2 is a cubic curve. */
  outCubic: [0.33, 1, 0.68, 1],
  /**
   * Equivalent to GSAP's `power4.out`.
   *
   * GSAP numbers its power eases from quadratic: power1 = quad, power2 = cubic,
   * power3 = quart, power4 = **quint**. So `power4.out` is ease-out-quint, not
   * ease-out-quart — a much later, harder deceleration.
   */
  outQuint: [0.22, 1, 0.36, 1],
  soft: [0.4, 0, 0.2, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** CSS `cubic-bezier()` strings, for GSAP's `CustomEase` and inline styles. */
export const easingCss = {
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOutExpo: 'cubic-bezier(0.87, 0, 0.13, 1)',
  outQuart: 'cubic-bezier(0.25, 1, 0.5, 1)',
  /** Equivalent to GSAP's `power2.out`. */
  outCubic: 'cubic-bezier(0.33, 1, 0.68, 1)',
  /** Equivalent to GSAP's `power4.out` — ease-out-quint. See `easing`. */
  outQuint: 'cubic-bezier(0.22, 1, 0.36, 1)',
  soft: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

/** Seconds. */
export const duration = {
  instant: 0.12,
  fast: 0.24,
  base: 0.42,
  slow: 0.72,
  cinematic: 1.2,
} as const;

/** Seconds. Standard offsets for staggered reveals. */
export const stagger = {
  tight: 0.04,
  base: 0.08,
  loose: 0.14,
} as const;

/** Named compositing layers — mirrors the `--z-*` tokens. */
export const zIndex = {
  base: 0,
  raised: 10,
  sticky: 100,
  navigation: 200,
  overlay: 300,
  modal: 400,
  cursor: 500,
} as const;

/** Tailwind's default breakpoints, in px, for JS-side media queries. */
export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type Easing = keyof typeof easing;
export type Duration = keyof typeof duration;
export type Breakpoint = keyof typeof breakpoints;

export const theme = {
  easing,
  easingCss,
  duration,
  stagger,
  zIndex,
  breakpoints,
} as const;

export type Theme = typeof theme;
