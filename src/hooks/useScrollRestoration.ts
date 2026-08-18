import { useEffect } from 'react';

/**
 * How many frames the restore keeps trying for.
 *
 * The document is not necessarily its full height on the frame the gallery
 * mounts, and the router resets the window to the top around the same moment.
 * Re-asserting the position for a few frames outlasts both without a timeout
 * that has to be guessed at. ~10 frames is under 170 ms — invisible, and long
 * past the point where either could still interfere.
 */
const RESTORE_FRAMES = 10;

/**
 * Remembers where a scrolling page was left, and puts it back on return.
 *
 * `sessionStorage`, not React state: the gallery unmounts when a project opens,
 * so anything held in a component is gone by the time it matters. Session scope
 * is deliberate — the position is worth restoring within a visit and stale
 * after it.
 *
 * ---------------------------------------------------------------------------
 * WHY THE RESTORE IS GUARDED, AND REPEATED
 * ---------------------------------------------------------------------------
 * The naive version — read the value, scroll to it once on the next frame —
 * silently failed, and stored `0` for its trouble. Two things happen in the
 * same handful of frames as the remount:
 *
 *   the router puts the window back at the top, which fires `scroll`. The
 *   listener below then wrote that `0` over the position just saved, so the
 *   *second* return was broken even if the first had worked.
 *
 *   the page is briefly shorter than its settled height, so a single
 *   `scrollTo` is clamped to whatever the document can offer at that instant.
 *
 * So: the target is read once, on mount; writes are suppressed until the
 * restore has finished; and the scroll is re-asserted each frame until it
 * actually lands. Both failure modes are addressed at their cause rather than
 * with a longer delay.
 *
 * @param key Storage key. Unique per scrollable surface.
 * @param enabled Skip while the surface is not ready to be scrolled.
 */
export function useScrollRestoration(key: string, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;

    const storageKey = `scroll:${key}`;
    const target = Number(sessionStorage.getItem(storageKey) ?? '0');

    let isRestoring = target > 0;
    let frameId = 0;
    let framesLeft = RESTORE_FRAMES;

    const restore = () => {
      window.scrollTo(0, target);

      framesLeft -= 1;
      // Landed, or out of patience. Either way, stop fighting the page and
      // start trusting the visitor's own scrolling again.
      if (Math.abs(window.scrollY - target) < 1 || framesLeft <= 0) {
        isRestoring = false;
        return;
      }
      frameId = requestAnimationFrame(restore);
    };

    if (isRestoring) frameId = requestAnimationFrame(restore);

    /**
     * The position to persist, kept here rather than read at unmount.
     *
     * By the time this hook's cleanup runs, the window has already been forced
     * back to 0: the incoming project view is `fixed inset-0`, so the document
     * collapses to one viewport and the browser clamps the scroll. Reading
     * `scrollY` at that point stores 0 every time, which is precisely the bug
     * this replaced.
     *
     * It is seeded from the stored value, not from `window.scrollY`, so a
     * cleanup that runs before the visitor has scrolled writes back what it
     * read instead of overwriting it with 0. That is not a hypothetical:
     * StrictMode mounts, tears down and remounts every effect in development,
     * and the teardown lands in exactly that window — it was erasing the
     * position a few milliseconds before the remount tried to use it.
     */
    let position = target;

    const remember = () => {
      if (isRestoring) return;
      // Only trust a reading while the page is still tall enough to hold one.
      // A collapsed document cannot report a real position — its 0 is an
      // artefact of the clamp, not something the visitor did.
      if (document.documentElement.scrollHeight <= window.innerHeight + 1) return;
      position = window.scrollY;
      sessionStorage.setItem(storageKey, String(position));
    };

    // Tracked on every scroll *and* flushed on unmount: `scroll` alone loses
    // the last position when a card is clicked mid-flick, and unmount alone
    // loses it if the tab is closed or reloaded from the gallery.
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', remember);
      sessionStorage.setItem(storageKey, String(position));
    };
  }, [enabled, key]);
}
