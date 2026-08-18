/**
 * Time-unit conversion.
 *
 * The codebase expresses durations in **seconds** (matching GSAP, Framer Motion
 * and `HTMLMediaElement.currentTime`), while `setTimeout` and CSS transitions
 * want milliseconds. Converting through these helpers keeps `* 1000` out of
 * component and hook code.
 */

export function secondsToMs(seconds: number): number {
  return seconds * 1000;
}

export function msToSeconds(milliseconds: number): number {
  return milliseconds / 1000;
}

/** CSS duration string, e.g. `1.2` → `'1200ms'`. */
export function secondsToCssDuration(seconds: number): string {
  return `${String(secondsToMs(seconds))}ms`;
}
