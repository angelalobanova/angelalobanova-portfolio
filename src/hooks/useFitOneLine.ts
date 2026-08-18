import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Shrink one line of text just enough that it stops wrapping.
 *
 * ---------------------------------------------------------------------------
 * WHY MEASURE RATHER THAN PICK A SIZE PER NAME
 * ---------------------------------------------------------------------------
 * The eight company names differ in length by more than double — "BreggFast"
 * against "Coca-Cola HBC Russia" — and the card they sit in is sized in `vw`,
 * so the space available changes with the window. A per-name font size baked
 * into the data would be right at one width and wrong at every other, and would
 * silently go wrong again the moment a name is edited.
 *
 * So the element is measured instead. The text is set `nowrap`, its natural
 * width is read once, and the font is scaled by exactly the ratio that makes it
 * fit — one pass, no iteration, no loop that could thrash. Nothing is truncated
 * and no ellipsis is ever shown: the name always appears in full, on one line.
 *
 * Re-runs whenever the element resizes, so it survives a window resize and the
 * `clamp()` steps that come with it.
 *
 * @param ref The element holding the single line.
 * @param text Re-measure when the content changes.
 */
export function useFitOneLine(ref: RefObject<HTMLElement | null>, text: string): void {
  /** The font size the element would use untouched, in px. */
  const baseRef = useRef<number | null>(null);

  const fit = useCallback(() => {
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;

    // Clear our own override before measuring, so the base is the stylesheet's
    // size and not the last size we happened to write.
    element.style.fontSize = '';
    baseRef.current = Number.parseFloat(getComputedStyle(element).fontSize);

    const available = parent.clientWidth;
    // `scrollWidth` on a `nowrap` element is the full unwrapped run.
    const natural = element.scrollWidth;
    if (!available || !natural || natural <= available) return;

    const base = baseRef.current;
    if (!base) return;
    // A hair under the exact ratio: sub-pixel rounding can otherwise leave the
    // line one pixel too wide and wrap it anyway.
    element.style.fontSize = `${String(Math.floor(base * (available / natural) * 100) / 100)}px`;
  }, [ref]);

  useLayoutEffect(fit, [fit, text]);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(fit);
    // The parent is what changes width; the element itself only follows.
    if (element.parentElement) observer.observe(element.parentElement);

    return () => {
      observer.disconnect();
    };
  }, [ref, fit]);
}
