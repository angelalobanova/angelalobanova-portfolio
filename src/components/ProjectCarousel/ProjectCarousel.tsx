import gsap from 'gsap';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ProjectOverlay } from '@/components/ProjectOverlay';
import { getShowcase } from '@/data/showcase';
import { isCompactViewport } from '@/hooks';
import { CONTROL, CONTROL_ARROW } from '@/styles/controls';
import { PAGE_INSET } from '@/styles/layout';
import type { Project } from '@/types';
import { cn } from '@/utils';

export interface ProjectCarouselProps {
  readonly projects: readonly Project[];
  /**
   * Which project to open on. Read once, on mount — the carousel owns the
   * active index from then on, so paging is unaffected by the route that
   * introduced it.
   */
  readonly initialIndex?: number;
}

/** How a card is presented, given its distance from the active index. */
type CardRole = 'center' | 'left' | 'right' | 'hidden';

/**
 * Look of each role.
 *
 * Only `translate`, `scale`, `opacity` and `filter` — nothing here touches
 * layout, so a transition cannot reflow the page.
 *
 * The active card is meant to dominate: at scale 1 it is the full card width,
 * sharp and unmodified. Previews drop to roughly a tenth of that, blur heavily
 * and dim — `brightness` as well as `opacity`, because on a black field opacity
 * alone flattens toward the background rather than reading as a darker image.
 */
const ROLE_STATE: Record<
  CardRole,
  { scale: number; opacity: number; blur: number; brightness: number; y: number }
> = {
  center: { scale: 1, opacity: 1, blur: 0, brightness: 1, y: 0 },
  left: { scale: 0.12, opacity: 0.38, blur: 9, brightness: 0.65, y: -40 },
  right: { scale: 0.12, opacity: 0.38, blur: 9, brightness: 0.65, y: -40 },
  hidden: { scale: 0.12, opacity: 0, blur: 9, brightness: 0.65, y: -40 },
};

/**
 * Clearance between the edge of the active artwork and the edge of a preview.
 *
 * The previews hug the active project rather than sitting out at the viewport
 * edges — the brief asks for a minimal gap, and with cut-out artwork on black
 * there is no frame to separate them, so proximity is what groups them.
 */
const SIDE_GAP_PX = 26;
/** Previews sit behind the active card. */
const ROLE_Z: Record<CardRole, number> = { center: 3, left: 2, right: 2, hidden: 1 };

const TRANSITION_SECONDS = 0.85;
const TRANSITION_EASE = 'power3.inOut';
/** Where the caption joins the timeline, so it settles into a move underway. */
const CAPTION_OFFSET_SECONDS = 0.18;
/** Wheel/trackpad travel required to commit to a slide. */
const WHEEL_THRESHOLD = 40;
/** Horizontal travel required to commit to a swipe. */
const SWIPE_THRESHOLD_PX = 50;

/**
 * Where the control rests while the project is closed.
 *
 * ---------------------------------------------------------------------------
 * ANCHORED TO THE VIEWER, NOT TO THE ARTWORK
 * ---------------------------------------------------------------------------
 * It used to be a fraction of the *active card's* box. Every hero PNG has its
 * own aspect ratio, and the cards are sized by height, so each project's card
 * is a different width — which meant the CTA landed somewhere slightly
 * different on screen for every project, and visibly jumped as you paged
 * through the portfolio. Measured against the viewport it holds one position
 * for the whole gallery, which is what a persistent CTA has to do.
 *
 * Vertically it is **aligned to the description**: the top of the button sits
 * on the same line as the first of the three description rows, measured from
 * that block rather than set as a distance from the bottom edge. The caption is
 * a fixed height on every project, but measuring is still the honest way to
 * express "level with that" — it stays true if the type scale ever moves.
 *
 * Horizontally it is a fraction of the viewport width, right of centre, so it
 * never sits over the middle of the composition and stays clear of the
 * information column. Expressed as a fraction rather than as pixels so it holds
 * its proportion at every window size, plus a literal offset Angela asked for
 * in pixels.
 *
 * `0.61583` is `0.72 − 150/1440`: the original placement, moved 150px left at
 * the 1440-wide viewport it was judged on. `offsetX` is the further 60px right.
 */
const BUTTON_REST = { x: 0.61583, offsetXPx: 60 } as const;

function roleFor(index: number, active: number, total: number): CardRole {
  const distance = (((index - active) % total) + total) % total;
  if (distance === 0) return 'center';
  if (distance === 1) return 'right';
  if (distance === total - 1) return 'left';
  return 'hidden';
}

/**
 * Distance from centre for a role.
 *
 * Derived from the active artwork's own width so the spacing holds regardless
 * of each PNG's aspect ratio: half the active card, plus half a scaled preview,
 * plus the gap.
 */
function offsetFor(role: CardRole, cardWidth: number): number {
  const previewScale = ROLE_STATE.left.scale;
  const step = cardWidth * (0.5 + previewScale / 2) + SIDE_GAP_PX;
  if (role === 'left') return -step;
  if (role === 'right') return step;
  // Parked further out, so it enters from beyond the edge rather than fading in
  // on top of the preview it is replacing.
  if (role === 'hidden') return step * 1.9;
  return 0;
}

/**
 * Cinematic three-card project carousel.
 *
 * One project is active at centre with the previous and next projects flanking
 * it, deliberately running past the viewport edges so it is obvious there is
 * more to see. Advancing slides the active card into the left preview slot
 * while the right preview grows into its place, all on one GSAP timeline so the
 * three moves read as a single continuous motion rather than three animations.
 *
 * The background is never touched: every slide sits on the same black.
 *
 * Card roles are derived from the distance to the active index, so the same
 * code drives three projects or thirty — only the roles change.
 *
 * Opening a project does not navigate. The whole card layer — character,
 * background title and client logo, which are one PNG — is wrapped in a single
 * group so the showcase can push *that* into the background without touching
 * the information column, which never moves.
 */
export function ProjectCarousel({ projects, initialIndex = 0 }: ProjectCarouselProps) {
  const heroGroupRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const infoColumnRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const descriptionRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLParagraphElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isAnimatingRef = useRef(false);
  /**
   * One queued step, at most.
   *
   * Every navigation route — wheel, trackpad, arrow keys, swipe — funnels into
   * `go`, so they already share one timeline. What differed was what happened
   * to input that arrived *during* a transition: it was dropped, so a fast
   * scroll or a held arrow key silently lost steps and the carousel felt
   * different depending on how hard you pushed it.
   *
   * Now the last direction asked for is remembered and run the moment the
   * current transition completes. Depth one on purpose: queueing every input
   * would let a flick spend the next four seconds catching up, which is the
   * opposite of deterministic.
   */
  const pendingDirectionRef = useRef<1 | -1 | null>(null);
  /** Lets the timeline's `onComplete` re-enter `go` without a circular hook. */
  const goRef = useRef<((direction: 1 | -1) => void) | null>(null);
  const wheelTotalRef = useRef(0);
  const touchStartXRef = useRef<number | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  /** Mirrors `activeIndex` for handlers that must not re-subscribe on change. */
  const activeIndexRef = useRef(initialIndex);
  /** What the visitor asked for. Drives the overlay's timeline direction. */
  const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
  /** Whether the overlay is in the DOM. Outlives `false` until the exit ends. */
  const [isShowcaseMounted, setIsShowcaseMounted] = useState(false);
  const total = projects.length;

  /** The target state of one card for a given active index. */
  const targetFor = useCallback(
    (index: number, active: number, cardWidth: number) => {
      const role = roleFor(index, active, total);
      const state = ROLE_STATE[role];

      return {
        x: offsetFor(role, cardWidth),
        y: state.y,
        scale: state.scale,
        opacity: state.opacity,
        filter: `blur(${String(state.blur)}px) brightness(${String(state.brightness)})`,
        zIndex: ROLE_Z[role],
      };
    },
    [total],
  );

  /**
   * Width of the artwork that will be active — the basis for preview spacing.
   *
   * Measured rather than assumed: cards are sized by height and each PNG has
   * its own aspect ratio, so no viewport fraction would be correct for all of
   * them. Read from the element's layout box, which is unaffected by the
   * transforms GSAP applies.
   */
  const activeCardWidth = useCallback((active: number) => {
    return cardRefs.current[active]?.offsetWidth ?? window.innerWidth * 0.4;
  }, []);

  /** Snaps every card into place with no animation — initial layout and resize. */
  const placeImmediately = useCallback(
    (active: number) => {
      const cardWidth = activeCardWidth(active);
      cardRefs.current.forEach((card, index) => {
        if (card) gsap.set(card, targetFor(index, active, cardWidth));
      });
    },
    [activeCardWidth, targetFor],
  );

  /**
   * Initial placement, and re-placement on resize.
   *
   * ⚠️ `activeIndex` is deliberately NOT a dependency, and this is the whole
   * reason transitions used to jump.
   *
   * `go` starts a GSAP timeline and calls `setActiveIndex` in the same breath.
   * With `activeIndex` in this dependency list, the state change re-ran the
   * effect on the very next commit and `placeImmediately` — which is
   * `gsap.set`, i.e. instant — snapped every card straight to its final
   * position, wiping the timeline that had just started. The transition was
   * being cancelled a frame after it began, which is exactly the "jump"
   * reported: whether you saw any motion at all came down to how the commit
   * happened to interleave with the first tween frame, and that varies by input
   * device. Hence "different depending on how you navigate".
   *
   * Snapping now happens only on mount and on resize. Every index change is
   * animated, by the one timeline, from every input.
   */
  useLayoutEffect(() => {
    placeImmediately(activeIndexRef.current);

    const handleResize = () => {
      placeImmediately(activeIndexRef.current);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [placeImmediately]);

  /**
   * Parks the control on the artwork while the project is closed.
   *
   * The button's place in the DOM is its *open* position, at the foot of the
   * information column — which is where the approved layout shows it once the
   * showcase is up. Closed, it is offset onto the paw. Opening therefore just
   * animates that offset back to zero, and closing restores it, so a single
   * pair of coordinates describes both states and they cannot disagree.
   *
   * Recomputed only when the project or the window changes, never per frame.
   */
  const parkButton = useCallback(() => {
    const button = buttonRef.current;
    const description = descriptionRef.current;
    if (!button || !description) return;

    /**
     * There is nowhere to park it on a phone.
     *
     * The rest position is a fraction of the viewport *width*, chosen to sit
     * right of centre and clear of the information column — a placement that
     * only means anything when the caption occupies a third of the screen and
     * the artwork the rest. At 375px it puts the control 291px from the left
     * edge and level with the description, which is over the caption and half
     * off the screen.
     *
     * So below the breakpoint the button stays where the DOM puts it: centred
     * under the subtitle. Zeroing rather than skipping matters — a window
     * dragged down across the breakpoint would otherwise keep the offset it was
     * given while wide. And zero is exactly what the overlay's timeline tweens
     * towards, so opening a project on a phone moves the control not at all,
     * which is the correct behaviour: it is already home.
     */
    if (isCompactViewport()) {
      gsap.set(button, { x: 0, y: 0 });
      return;
    }

    // Read the button's own untransformed centre by backing out whatever
    // offset GSAP currently holds — cheaper and steadier than clearing the
    // transform, measuring, and putting it back.
    const currentX = Number(gsap.getProperty(button, 'x'));
    const currentY = Number(gsap.getProperty(button, 'y'));
    const rect = button.getBoundingClientRect();
    const restCentreX = rect.left + rect.width / 2 - currentX;
    const restCentreY = rect.top + rect.height / 2 - currentY;

    // Top edge of the button on the top edge of the description block.
    //
    // The description's own GSAP `y` is backed out first, the same way the
    // button's is above. Paging runs a caption tween from `y: 18`, and parking
    // happens while that tween is still in flight — measuring the transformed
    // box put the button 18px low on every project but the first.
    const descriptionY = Number(gsap.getProperty(description, 'y'));
    const descriptionTop = description.getBoundingClientRect().top - descriptionY;

    gsap.set(button, {
      x: BUTTON_REST.x * window.innerWidth + BUTTON_REST.offsetXPx - restCentreX,
      y: descriptionTop + rect.height / 2 - restCentreY,
    });
  }, []);

  useLayoutEffect(() => {
    // Only while closed: once the showcase opens, the offset belongs to the
    // overlay's timeline and must not be written from underneath it.
    if (isShowcaseOpen || isShowcaseMounted) return;

    parkButton();
    const handleResize = () => {
      parkButton();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeIndex, isShowcaseMounted, isShowcaseOpen, parkButton]);

  const go = useCallback(
    (direction: 1 | -1) => {
      if (total === 0) return;

      // Queued rather than dropped, so no input is ever lost and no transition
      // is ever cut short.
      if (isAnimatingRef.current) {
        pendingDirectionRef.current = direction;
        return;
      }
      isAnimatingRef.current = true;

      const next = (((activeIndexRef.current + direction) % total) + total) % total;
      activeIndexRef.current = next;
      setActiveIndex(next);

      // Nothing should be running — `isAnimatingRef` guarantees it — but kill
      // defensively so a stray tween can never overlap the new one.
      timelineRef.current?.kill();

      /**
       * One timeline drives the whole change.
       *
       * Every card tween starts at position 0 and shares the same duration and
       * ease, so the outgoing project shrinking and the incoming one growing
       * are two halves of a single motion rather than animations that happen to
       * overlap. Because the values come from `ROLE_STATE` and the timeline
       * defaults, every project transitions identically — the behaviour does
       * not change as the library grows.
       */
      const timeline = gsap.timeline({
        defaults: { duration: TRANSITION_SECONDS, ease: TRANSITION_EASE },
        onComplete: () => {
          isAnimatingRef.current = false;
          // Run whatever arrived mid-flight, through the same function and so
          // the same timeline. The transition never overlaps and never jumps.
          const queued = pendingDirectionRef.current;
          pendingDirectionRef.current = null;
          if (queued !== null) goRef.current?.(queued);
        },
      });
      timelineRef.current = timeline;

      const cardWidth = activeCardWidth(next);
      cardRefs.current.forEach((card, index) => {
        if (card) timeline.to(card, targetFor(index, next, cardWidth), 0);
      });

      // The caption joins the same timeline, offset slightly, so the text
      // settles into a move already underway instead of starting its own.
      const captions = [
        titleRef.current,
        subtitleRef.current,
        descriptionRef.current,
        counterRef.current,
      ].filter((element) => element !== null);

      timeline.fromTo(
        captions,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.07 },
        CAPTION_OFFSET_SECONDS,
      );

      // The button fades with the caption but is deliberately excluded from the
      // `y` tween above: its transform carries the parking offset, and a
      // `fromTo` on `y` would wipe it and drop the control back into the column.
      if (buttonRef.current) {
        timeline.fromTo(
          buttonRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.55, ease: 'power3.out' },
          CAPTION_OFFSET_SECONDS + 0.21,
        );
      }
    },
    [activeCardWidth, targetFor, total],
  );

  useEffect(() => {
    goRef.current = go;
  }, [go]);

  // The timeline outlives any single render, so it is killed explicitly rather
  // than left to garbage collection with tweens still scheduled.
  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Navigation                                                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    // Suspended while the showcase is up: the wheel and the arrow keys belong
    // to the panel then, and changing the project behind an open overlay would
    // leave the two describing different work.
    if (isShowcaseMounted) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      // Momentum keeps firing long after the fingers lift, so a trackpad flick
      // would otherwise bank thousands of pixels during a transition and spend
      // them the instant it ended. Discard deltas while animating; `go` has
      // already queued the step the gesture asked for.
      if (isAnimatingRef.current) {
        wheelTotalRef.current = 0;
        return;
      }

      // Trackpads emit a stream of small deltas; accumulating means one gesture
      // commits to exactly one slide instead of flying through several.
      wheelTotalRef.current += event.deltaY + event.deltaX;

      if (Math.abs(wheelTotalRef.current) >= WHEEL_THRESHOLD) {
        go(wheelTotalRef.current > 0 ? 1 : -1);
        wheelTotalRef.current = 0;
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') go(1);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') go(-1);
    };

    const handleTouchStart = (event: TouchEvent) => {
      touchStartXRef.current = event.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (event: TouchEvent) => {
      const start = touchStartXRef.current;
      const end = event.changedTouches[0]?.clientX;
      touchStartXRef.current = null;
      if (start === null || end === undefined) return;

      const travel = start - end;
      if (Math.abs(travel) >= SWIPE_THRESHOLD_PX) go(travel > 0 ? 1 : -1);
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [go, isShowcaseMounted]);

  /** Escape closes the showcase — the one dismissal a takeover must always have. */
  useEffect(() => {
    if (!isShowcaseOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsShowcaseOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isShowcaseOpen]);

  const active = projects[activeIndex];
  if (!active) return null;

  const descriptionLines = active.descriptionLines ?? [];
  const showcase = getShowcase(active, activeIndex);

  // The one way the showcase closes. Both the «Закрыть проект» control and the
  // panel's own ✕ call this, so the reverse animation cannot diverge.
  const closeShowcase = () => {
    setIsShowcaseOpen(false);
  };

  const toggleShowcase = () => {
    if (isShowcaseOpen) {
      closeShowcase();
      return;
    }
    setIsShowcaseMounted(true);
    setIsShowcaseOpen(true);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Selected projects"
      className="fixed inset-0 overflow-hidden bg-black"
    >
      {/* The hero composition, as one group.
          Every card is a single PNG carrying the character, the large
          background title and the client logo together, so pushing this one
          element back is exactly the "animate only the hero" the brief asks
          for — and it leaves each card's own GSAP transform untouched, because
          the recession is applied to their parent rather than to them. */}
      <div ref={heroGroupRef} className="absolute inset-0">
        {projects.map((project, index) => (
          <div
            key={project.id}
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
            aria-hidden={index !== activeIndex}
            // Centred by layout — `inset-0` plus `margin: auto` with a definite
            // height centres on both axes without any transform. `w-fit` is
            // required: with `inset-0`, an `auto` width resolves to *fill*,
            // which would make the box the full viewport and wreck the preview
            // spacing (it is derived from the active card's width).
            //
            // Height is the full viewport (`dvh`, so mobile browser chrome does
            // not clip it); width follows each PNG's own aspect ratio, so the
            // artwork is never cropped, stretched or distorted.
            //
            // Deliberately NOT `translate-x-1/2`: GSAP writes `transform` and
            // clears the separate `translate` property, folding the -50% into
            // its own matrix. It did that for some cards and not others, which
            // put the left preview ~300px out of place. Leaving transforms
            // entirely to GSAP removes the conflict.
            // ------------------------------------------------------------
            // On a phone the artwork is a *cover*, not a stage.
            // ------------------------------------------------------------
            // `h-dvh` is what makes the desktop composition: the character is
            // life-size, the title and the logo baked into the PNG are legible,
            // and the caption sits in the space beside her. A phone is 375px
            // wide — the same card fills the screen top to bottom, the caption
            // lands on top of it, and the result is one enormous photograph
            // with type over it.
            //
            // So below `md` the card is capped at 38dvh and parked in the upper
            // third, which is what puts real black above it and, more
            // importantly, leaves the whole lower half of the screen black for
            // the name, the subtitle and the button. `bottom-auto` is what lets
            // `top` place it: with `inset-0` both edges are pinned and a
            // definite height would be ignored. The horizontal `m-auto` still
            // centres it.
            //
            // Nothing here reaches the ≥md path — the preview spacing is
            // measured from the card's own box at runtime, so it simply follows
            // the smaller card.
            className="absolute inset-0 m-auto h-dvh w-fit max-md:top-[calc(var(--spacing)*22)] max-md:bottom-auto max-md:h-[38dvh]"
            style={{ willChange: 'transform, opacity, filter' }}
          >
            <img
              src={project.heroImage.src}
              alt={project.heroImage.alt}
              // Intrinsic size reserves the box before the file loads — no shift.
              width={project.heroImage.width}
              height={project.heroImage.height}
              className="h-full w-auto"
              // Adjacent slides are decoded up front so advancing never waits.
              loading="eager"
              decoding="async"
              draggable={false}
            />
          </div>
        ))}
      </div>

      {/* Editorial caption, lower-left with generous margins. Hierarchy is
          carried by size and weight alone — no rules, boxes or shadows, so the
          type never competes with the imagery behind it.

          This whole column is fixed: it does not move, blur or dim when the
          showcase opens. Only the hero behind it recedes. */}
      <div
        className={cn(
          PAGE_INSET,
          'pointer-events-none absolute inset-x-0 bottom-[clamp(2rem,6vh,4rem)] z-10 flex items-end justify-between gap-8',
          // Below `md` the row becomes a column: there is no width to put the
          // counter beside the caption, and the caption is no longer *beside*
          // the artwork but under it. See the block's own mobile classes.
          'max-md:flex-col max-md:items-stretch max-md:gap-3',
        )}
      >
        {/* Nudged in from the corner for breathing room against the large
            centred artwork: ~80px right and ~50px up at a 1440x900 viewport.
            Expressed as clamped viewport units so the offset collapses on small
            screens instead of pushing the block off the edge. Only the block
            moves — the counter keeps its own corner. */}
        <div
          ref={infoColumnRef}
          // Widened from 21rem. Angela authors the subtitle's line breaks per
          // project ("exactly two lines", with the break where she puts it),
          // and at the old measure her longest lines wrapped a second time and
          // were clipped by the reserved box. The column now fits the longest
          // authored line at the subtitle's own size.
          // No left margin of its own: the column starts on `PAGE_INSET`, the
          // same line the navigation and every page's content start on, so the
          // title, the subtitle and the description share one vertical guide
          // with the mark in the header above them.
          // Below `md`: the column *is* the screen, so the desktop measure —
          // which exists to keep the caption clear of the artwork beside it —
          // is dropped, and the bottom margin with it. The block sits on black
          // under the cover, with the page inset as its only guide.
          className="mb-[clamp(0rem,5.56vh,3.125rem)] max-w-[min(29rem,60vw)] max-md:mb-0 max-md:max-w-none"
        >
          {/* ------------------------------------------------------------
              THE HEADER RESERVES ITS SPACE — 1 line, 2 lines, 3 lines.

              Title, subtitle and description are boxes of fixed height rather
              than blocks that grow with their content, so the column is the
              same height on every project and nothing below it moves as you
              page through the portfolio. Heights are in `em`, so each box is
              exactly N lines of *its own* type at every viewport — the sizes
              are fluid `clamp()`s and a `rem` height would drift out of step
              with them.

              Short copy keeps the empty space; long copy is clipped to its
              line budget. Both are deliberate: the alternative is a header
              that jumps, which is what this exists to stop.
              ------------------------------------------------------------ */}
          {/* `h1`, not `h2`: on `/work/:slug` this *is* the page's subject, and
              a project page with no first-level heading tells a crawler and a
              screen reader nothing about which project it is on. The showcase
              panel's own title stays an `h2` under it, which is the correct
              order rather than a competing heading.

              Nothing about the rendering changes — same element position, same
              classes, same ref. Only the tag. */}
          <h1
            ref={titleRef}
            // `font-sans` is explicit and load-bearing. The global heading rule
            // in `base.css` sets every h1-h4 to `--font-display`, whose first
            // family ('Editorial') is not installed, so headings silently fall
            // through to Times New Roman. This pins the title to the sans
            // stack, which resolves to SF Pro on macOS.
            // 1 line: `1 x 1.12` line-height. Overlong names ellipsise rather
            // than wrapping and pushing everything under them down.
            className="h-[1.12em] overflow-hidden font-sans text-[clamp(2rem,3.4vw,3.125rem)] leading-[1.12] font-light tracking-[-0.015em] text-ellipsis whitespace-nowrap text-content"
          >
            {active.previewTitle ?? active.title}
          </h1>

          {/* 3 lines: `3 x 1.375` (`leading-snug`). Raised from two when a
              project needed a three-line subtitle — the reservation is what
              keeps every header the same height, so it is raised for all of
              them at once rather than made conditional. A shorter subtitle
              keeps the remaining lines as space. */}
          <p
            ref={subtitleRef}
            // `whitespace-pre-line` so a subtitle can author its own break —
            // the same rule the showcase tagline follows. Subtitles without a
            // newline are unaffected; there is nothing to honour.
            className="mt-[0.5em] line-clamp-3 h-[4.125em] text-[clamp(0.875rem,1.25vw,1.0625rem)] leading-snug font-medium whitespace-pre-line text-content"
          >
            {active.subtitle}
          </p>

          {/* 3 lines: `3 x 1.65`. Always rendered — a project with no
              description reserves the same space as one with three lines,
              which is the whole point. `overflow-hidden` rather than
              `line-clamp-3`: the lines are separate paragraphs, and
              `-webkit-box` collapses them into one flowing block. */}
          <div
            ref={descriptionRef}
            className="mt-[1.15em] h-[4.95em] overflow-hidden text-[clamp(0.75rem,0.92vw,0.875rem)] leading-[1.65] font-light text-content/45"
          >
            {descriptionLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>

          {/* The one control. Its place in the DOM is its open position; while
              the project is closed it rests low in the viewer (see
              `parkButton`), so the same element serves both states and the
              close animation is the open one run backwards.

              ----------------------------------------------------------------
              A GLASS CTA THAT HAS TO READ OVER ANY ARTWORK
              ----------------------------------------------------------------
              It floats over twenty different compositions, several of them
              bright, so it cannot rely on the page being black behind it. The
              treatment is real frosted glass — a semi-transparent white fill
              over an 18px `backdrop-blur`, hairline white border, white text —
              which stays legible on a light image because the blur flattens
              whatever is under it into a soft, even field.

              The outer `shadow` is doing two jobs: the tight offset layer is
              the soft drop shadow, and the wide, very low-opacity black spread
              is the local contrast guard the brief asks for. It is a halo
              rather than a plate — at 22% black over 70px it is not visible as
              a shape, only as the artwork quietly losing a little brightness
              right where the type sits.

              `scale` is a separate CSS property in Tailwind v4, so the hover
              scale composes with GSAP's `transform` instead of fighting it —
              which is also why the transition names `scale` explicitly rather
              than relying on `transition-transform`. */}
          <button
            ref={buttonRef}
            type="button"
            onClick={toggleShowcase}
            aria-expanded={isShowcaseOpen}
            // The reference control, from `styles/controls` — the same values
            // the navigation uses. What is added here is only this instance's
            // geometry: it is full-width within the column, and its label sits
            // apart from the arrow.
            className={cn(
              CONTROL,
              'pointer-events-auto mt-[1.6em] w-full max-w-[13.75rem] justify-between',
              // Below `md` it is centred on the screen and given its own air.
              // On desktop the control is not in this position at all — it is
              // parked out over the artwork by `parkButton`, and the column is
              // only where it comes back to when a project opens. On a phone
              // there is no artwork beside the text to park it on, so it stays
              // where the DOM puts it and simply centres. `mx-auto` and the
              // margin are all that is added; the pill itself is untouched.
              'max-md:mx-auto max-md:mt-8',
            )}
          >
            {/* Both labels are stacked so the swap is a cross-fade with no
                reflow — the button never changes size, only what it says. */}
            <span className="relative block flex-1 text-left">
              <span
                aria-hidden={isShowcaseOpen}
                className="block transition-opacity duration-300 ease-out"
                style={{ opacity: isShowcaseOpen ? 0 : 1 }}
              >
                Открыть проект
              </span>
              <span
                aria-hidden={!isShowcaseOpen}
                className="absolute inset-0 block transition-opacity duration-300 ease-out"
                style={{ opacity: isShowcaseOpen ? 1 : 0 }}
              >
                Закрыть проект
              </span>
            </span>
            {/* The arrow steps 5px right on hover — the whole of the motion,
                deliberately. Its own element so the translate cannot collide
                with the parking transform GSAP writes on the button. */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={CONTROL_ARROW}
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>

        <p
          ref={counterRef}
          className="shrink-0 text-[clamp(0.625rem,0.8vw,0.75rem)] tracking-[0.18em] text-content/55 tabular-nums"
        >
          {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </p>
      </div>

      {isShowcaseMounted && (
        <ProjectOverlay
          key={active.slug}
          showcase={showcase}
          title={active.title}
          open={isShowcaseOpen}
          onRequestClose={closeShowcase}
          onClosed={() => {
            // Both, always. Clearing only `mounted` would leave `open` true
            // with nothing on screen, and the button still saying "Закрыть".
            setIsShowcaseOpen(false);
            setIsShowcaseMounted(false);
          }}
          heroGroupRef={heroGroupRef}
          buttonRef={buttonRef}
          boundaryRef={infoColumnRef}
        />
      )}
    </section>
  );
}
