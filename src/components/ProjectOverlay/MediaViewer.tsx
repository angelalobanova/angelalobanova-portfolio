import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import type { MediaItem } from '@/data/projectMedia';

export interface MediaViewerProps {
  /**
   * The whole navigable set — images only. Videos play in place and PDFs have
   * their own viewer, so neither belongs in a stepping sequence.
   */
  readonly items: readonly MediaItem[];
  /** Index into `items`, or `null` when the viewer is closed. */
  readonly index: number | null;
  /** Asks for a different index. Already wrapped, so it is always in range. */
  readonly onNavigate: (index: number) => void;
  readonly onClose: () => void;
}

/**
 * Fullscreen viewer for one image.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS NOT RENDERED INSIDE THE PANEL
 * ---------------------------------------------------------------------------
 * It used to be, and that is exactly why images opened cropped. The showcase
 * panel carries a `backdrop-filter`, and any element with one becomes the
 * **containing block for its fixed-position descendants** — so `fixed inset-0`
 * inside the panel resolves to the panel's own box, not the viewport. The
 * viewer was therefore never fullscreen: it was panel-sized, and a tall drawing
 * had nowhere to go. The panel's `clip-path` reveal would have clipped it too.
 *
 * It is now **portalled to `document.body`**, which settles the whole class of
 * problem rather than one instance of it. As a descendant of the overlay it was
 * subject to that tree's `pointer-events: none`, its `z-index` stacking
 * context, its `aria-hidden`, and the panel's `backdrop-filter` — any one of
 * which can stop a click reaching the close button, and which is why patching
 * the layering kept not being enough. At the top of the document the viewer
 * owns its own stacking and hit-testing outright.
 *
 * ---------------------------------------------------------------------------
 * WHY THE IMAGE IS CAPPED IN VIEWPORT UNITS
 * ---------------------------------------------------------------------------
 * `max-h-full` only resolves when the parent has a definite height, which is
 * what quietly failed before. `92vh`/`92vw` are absolute, so `object-contain`
 * always has a real box to fit inside — and one cap per axis is what lets a
 * portrait drawing and a landscape dieline both arrive whole.
 */
/** Both arrows, so they cannot drift apart. */
const ARROW =
  'absolute top-1/2 z-20 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/[0.16] bg-white/[0.08] text-content shadow-[0_8px_24px_-12px_rgb(0_0_0/0.9)] backdrop-blur-[10px] transition-[background-color,border-color,scale] duration-200 ease-out hover:scale-105 hover:border-white/35 hover:bg-white/[0.16]';

export function MediaViewer({ items, index, onNavigate, onClose }: MediaViewerProps) {
  const item = index === null ? undefined : items[index];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const touchXRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  /**
   * Moves the cursor, wrapping at both ends.
   *
   * Held in a ref so the key handler can be bound once, for the life of the
   * open viewer, rather than re-subscribed on every step.
   */
  const stepRef = useRef<(delta: number) => void>(() => undefined);
  useEffect(() => {
    stepRef.current = (delta) => {
      if (index === null || items.length === 0) return;
      onNavigate((index + delta + items.length) % items.length);
    };
  }, [index, items.length, onNavigate]);

  /** Locks the page behind the viewer, and restores it exactly on close. */
  useEffect(() => {
    if (!item) return;

    const { overflow } = document.body.style;
    const scrollY = window.scrollY;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = overflow;
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    };
  }, [item]);

  useEffect(() => {
    if (!item) return;

    /**
     * Captured, not bubbled.
     *
     * The carousel also listens for Escape, to close the whole showcase. Both
     * are on `window`, so bubble ordering between them is a matter of which
     * mounted first — not something to rely on. Listening in the capture phase
     * and stopping propagation guarantees Escape closes the innermost thing
     * first: the image, then the showcase.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        // Captured too: the carousel behind also steps on the arrows, and the
        // viewer is the innermost thing on screen.
        event.stopPropagation();
        event.preventDefault();
        stepRef.current(event.key === 'ArrowLeft' ? -1 : 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [item]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const image = imageRef.current;
    if (!item || !root || !image) return;

    const timeline = gsap.timeline();
    timeline.fromTo(
      root,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' },
    );
    // Settles rather than pops — the same vocabulary as the panel itself.
    timeline.fromTo(
      image,
      { opacity: 0, scale: 0.965, y: 14 },
      { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'power3.out' },
      0.05,
    );

    return () => {
      timeline.kill();
    };
    // Keyed on the picture, not the object: `item` is a fresh reference on
    // every parent render and would restart the fade continuously.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.src]);

  if (!item) return null;

  const step = (delta: number) => {
    stepRef.current(delta);
  };

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр изображения"
      className="pointer-events-auto fixed inset-0 z-[var(--z-cursor)] bg-black"
    >
      {/*
        The backdrop is its own layer, behind everything, and it is the only
        thing carrying a dismiss handler.

        This is what fixes the close button. Previously the handler sat on the
        container, so the image needed `stopPropagation` to avoid closing on
        every click — and that same guard, plus the container handler firing
        underneath, made the ✕ unreliable. As a sibling layer the backdrop
        cannot receive clicks meant for the image or the button at all: events
        propagate to ancestors, never across siblings. No guards needed.
      */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть просмотр"
        tabIndex={-1}
        className="absolute inset-0 z-0 cursor-default"
      />

      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-[2vmin]"
        onTouchStart={(event) => {
          touchXRef.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const from = touchXRef.current;
          const to = event.changedTouches[0]?.clientX;
          touchXRef.current = null;
          if (from === null || to === undefined) return;
          // Same threshold the carousel uses, so a swipe feels identical here.
          if (Math.abs(from - to) >= 50) step(from - to > 0 ? 1 : -1);
        }}
        style={{ pointerEvents: 'auto' }}
      >
        <img
          key={item.src}
          ref={imageRef}
          src={item.src}
          alt=""
          className="max-h-[92vh] max-w-[92vw] object-contain"
          decoding="async"
          draggable={false}
        />
      </div>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => {
              step(-1);
            }}
            aria-label="Предыдущее изображение"
            className={ARROW + ' left-[max(0.75rem,2vmin)]'}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => {
              step(1);
            }}
            aria-label="Следующее изображение"
            className={ARROW + ' right-[max(0.75rem,2vmin)]'}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>

          <p className="absolute bottom-[max(1rem,2vmin)] left-1/2 z-20 -translate-x-1/2 text-[clamp(0.625rem,0.72vw,0.75rem)] tracking-[0.18em] text-content/50 tabular-nums">
            {String((index ?? 0) + 1).padStart(2, '0')} /{' '}
            {String(items.length).padStart(2, '0')}
          </p>
        </>
      )}

      {/* Above both, always. */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть просмотр"
        className="absolute top-[max(1rem,2vmin)] right-[max(1rem,2vmin)] z-20 grid size-11 cursor-pointer place-items-center rounded-full border border-white/[0.16] bg-white/[0.08] text-content shadow-[0_8px_24px_-12px_rgb(0_0_0/0.9)] backdrop-blur-[10px] transition-[background-color,border-color,scale] duration-200 ease-out hover:scale-105 hover:border-white/35 hover:bg-white/[0.16]"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}
