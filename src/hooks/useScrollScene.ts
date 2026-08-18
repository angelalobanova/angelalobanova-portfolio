import { type RefObject, useEffect, useRef } from 'react';

export interface ScrollScene {
  /** Put this on the tall spacer. Its height is what the scene is scrolled through. */
  readonly trackRef: RefObject<HTMLDivElement | null>;
}

/**
 * Scroll held in reserve at the end, as a fraction of the viewport.
 *
 * Progress reaches 1 while there is still this much track left, so the scene is
 * finished and frozen *before* the sticky stage can possibly release.
 *
 * Without it the two events land on the same pixel: progress hits 1 exactly as
 * the container runs out, and any disagreement between the track's height and
 * the stage's — a fractional `dvh`, a scrollbar appearing, mobile browser
 * chrome collapsing — lets the stage slide up in the last frames. That is the
 * jump, and the page background showing under the lifted stage is the black
 * band.
 *
 * The reserve is also, exactly, the scroll left over after the scene has
 * finished: `TAIL_FACTOR × viewport` pixels in which nothing can happen. It was
 * half a viewport, which was long enough to be *felt* — the scene ended and the
 * visitor could still scroll most of a screen with the picture frozen. At 0.02
 * that dead zone is under twenty pixels: enough to absorb a fractional `dvh`,
 * far too little to notice.
 *
 * It cannot be zero. The stage un-pins the moment the track runs out, and
 * landing progress 1 on that same pixel means any sub-pixel disagreement shows
 * as the stage lifting in the final frame.
 */
export const TAIL_FACTOR = 0.02;

/**
 * Turns page scroll into a 0 → 1 progress and hands it to a per-frame callback.
 *
 * ---------------------------------------------------------------------------
 * WHY A TALL TRACK AND A STICKY STAGE, NOT HIJACKED WHEEL EVENTS
 * ---------------------------------------------------------------------------
 * The obvious way to "pin the screen and let the wheel drive an animation" is
 * to `preventDefault()` on wheel and integrate the deltas by hand. It is also
 * the wrong way: it breaks the scrollbar, the keyboard, touch, trackpad
 * momentum, Find-on-page and every accessibility affordance that depends on the
 * document actually scrolling.
 *
 * Instead the scene is a tall track with a `position: sticky` stage inside it.
 * The stage stays put — visually the screen is fixed, which is the brief — while
 * the document scrolls past behind it, and progress is simply how far through
 * the track we are. Every input works because nothing was intercepted.
 *
 * ---------------------------------------------------------------------------
 * WHY THE CALLBACK IS A REF AND THE LOOP IS rAF
 * ---------------------------------------------------------------------------
 * Progress changes every frame. Putting it in React state would re-render the
 * whole scene sixty times a second; the house rule is explicit that per-frame
 * values go through refs and imperative writes. So this reads the scroll
 * position on an animation frame and calls `onProgress`, which writes straight
 * to the DOM. Nothing re-renders while scrolling.
 *
 * The loop is only alive while the track is anywhere near the viewport, so the
 * rest of the site costs nothing.
 *
 * @param onProgress Called with 0 → 1. Held in a ref, so a caller that
 *   re-renders does not restart the loop.
 */
export function useScrollScene(onProgress: (progress: number) => void): ScrollScene {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onProgress);
  useEffect(() => {
    callbackRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    let running = false;
    let last = -1;

    const read = () => {
      const { top, height } = track.getBoundingClientRect();
      // The distance the scene is scrolled through: the track, less one
      // viewport (the stage itself) and less the reserve above. Guarded, so a
      // short track cannot divide by zero.
      const travel = Math.max(1, height - window.innerHeight * (1 + TAIL_FACTOR));
      const progress = Math.min(1, Math.max(0, -top / travel));

      // Sub-pixel scrolls produce identical progress; skipping them keeps the
      // video from being asked to seek to a time it is already at.
      if (Math.abs(progress - last) > 0.0002) {
        last = progress;
        callbackRef.current(progress);
      }

      frame = requestAnimationFrame(read);
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(read);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    // Only run while the scene is on screen. `rootMargin` starts it a little
    // early so the first frame is already correct when it appears.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) start();
        else stop();
      },
      { rootMargin: '100px' },
    );
    observer.observe(track);

    return () => {
      observer.disconnect();
      stop();
    };
  }, []);

  return { trackRef };
}
