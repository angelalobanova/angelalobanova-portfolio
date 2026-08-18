import { useSyncExternalStore } from 'react';

import { SHOWCASE_PANEL } from '@/data/showcase';

/**
 * A viewport too small for the desktop compositions — narrow **or** short.
 *
 * ---------------------------------------------------------------------------
 * WHY HEIGHT IS PART OF THE QUESTION
 * ---------------------------------------------------------------------------
 * Width alone was the rule, and a phone held sideways broke it. At 812×375 and
 * 932×430 the site is "desktop" by width and gets the desktop résumé — a scene
 * built for a 900px-tall window, whose panels are placed from the vertical
 * centre. Measured at 932×430, nine of nineteen blocks were cut off by the
 * stage's own `overflow: hidden`: «программы», «нейросети» and seven of the
 * experience cards. The composition was not too narrow; it was too short.
 *
 * 500px is chosen to sit between the two things that must not be confused: the
 * tallest phone in landscape is 430px (iPhone 15 Pro Max turned sideways), and
 * the shortest window anyone works in is comfortably above it — a 1024×768
 * iPad, a 900×700 half-screen browser. Both stay desktop.
 *
 * The width half is unchanged and still comes from `SHOWCASE_PANEL.mobile`, so
 * the panel's measured geometry and the Tailwind `md:` branches still change
 * over at the same pixel they always did.
 *
 * ⚠️ The comma is a media-query *or*. Adding a height term widened what counts
 * as compact, so everything reading this hook now also switches on a short
 * window: the mobile résumé (the point), the gallery's row cap and the
 * carousel's button parking. All three are the compact behaviour and all three
 * are the right answer on a 375px-tall screen.
 */
const MAX_COMPACT_HEIGHT_PX = 500;

const QUERY =
  `(max-width: ${String(SHOWCASE_PANEL.mobile.breakpointPx - 0.02)}px),` +
  ` (max-height: ${String(MAX_COMPACT_HEIGHT_PX)}px)`;

/**
 * The same question, asked once rather than subscribed to.
 *
 *
 * For imperative code that already re-runs when it matters — a GSAP placement
 * recomputed on resize, say. It shares {@link QUERY} with the hook, so a
 * component and the layout maths beside it can never disagree about where the
 * breakpoint is.
 */
export function isCompactViewport(): boolean {
  return window.matchMedia(QUERY).matches;
}

/**
 * True below the mobile breakpoint.
 *
 * ---------------------------------------------------------------------------
 * WHY A HOOK, WHEN THE SITE OTHERWISE BRANCHES IN CLASSES
 * ---------------------------------------------------------------------------
 * A media query can restyle an element; it cannot change how many items a
 * component puts in a row. The galleries that take an authored `rowPattern`
 * write their track list as an inline `repeat(N, 1fr)` — a number computed in
 * JS, invisible to CSS — so a row authored as four pictures stays four pictures
 * on a 320px panel, at 70px each. Those are the layouts that need to *know*.
 *
 * Everywhere a Tailwind variant can do the job, it does. This is for the cases
 * where it cannot.
 *
 * Subscribed rather than read once, so rotating a phone or dragging a window
 * across the breakpoint re-lays out instead of keeping the composition it
 * happened to load with.
 *
 * `useSyncExternalStore` rather than the `useState` + `useEffect` pair the
 * reduced-motion hook uses: the viewport width is a value that lives outside
 * React and can change between a render and the effect that would subscribe to
 * it. This reads it *during* render and re-reads it on subscribe, which is
 * exactly the case the primitive exists for — and it avoids the cascading
 * re-render that setting state in an effect body causes.
 */
function subscribe(onChange: () => void): () => void {
  const mediaQuery = window.matchMedia(QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

export function useCompactViewport(): boolean {
  return useSyncExternalStore(subscribe, isCompactViewport, () => false);
}
