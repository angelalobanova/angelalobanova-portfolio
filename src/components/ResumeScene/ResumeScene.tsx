import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { LogoMarquee } from '@/components/LogoMarquee';
import { CONTACT_LINKS } from '@/data/contact';
import { EXPERIENCE, FREELANCE, RECENT_EXPERIENCE } from '@/data/resumeExperience';
import {
  AI_TOOLS,
  EXP_LEFT_REVEAL,
  EXP_RIGHT_REVEAL,
  EXPERIENCE_ACTORS,
  EXPERIENCE_HEADINGS,
  FINALE_ACTORS,
  FINALE_LEFT_REVEAL,
  FINALE_RIGHT_REVEAL,
  FINALE_WORDS,
  GREETING_ACTORS,
  GREETING_BUTTONS,
  GREETING_LINES,
  GREETING_LINES_RIGHT,
  LEFT_REVEAL,
  PLATES_PER_SIDE,
  RECENT_ACTORS,
  RECENT_LEFT_REVEAL,
  RECENT_RIGHT_REVEAL,
  RECENT_YEARS,
  REVEAL_RISE_PX,
  REVEAL_SHIFT_PX,
  RIGHT_REVEAL,
  SCENE_COPY,
  type SceneActor,
  SOFTWARE_TOOLS,
  TOOLS_ACTORS,
  TOOLS_LEFT_REVEAL,
  TOOLS_RIGHT_REVEAL,
} from '@/data/resumeScene';
import { TAIL_FACTOR, useScrollScene } from '@/hooks/useScrollScene';
import { CONTROL, CONTROL_ARROW, CONTROL_LARGE } from '@/styles/controls';
import { PAGE_INSET } from '@/styles/layout';
import { SCENE_DISPLAY } from '@/styles/typography';
import type { ContactIcon } from '@/types';
import { cn } from '@/utils';

import { CONTACT_GLYPHS } from '../ContactRail/contactGlyphs';
import { ExperienceCard } from './ExperienceCard';
import { actorState, band, ease } from './sceneMath';

/**
 * How tall the track is: four screens of scene, plus the half-screen the hook
 * holds in reserve, plus the screen the stage itself occupies.
 *
 * **`dvh`, not `vh`, and this matters.** The stage is `h-dvh`; if the track were
 * measured in `vh` the two would disagree on any browser where the dynamic
 * viewport differs from the large one — Safari, a collapsing URL bar, a
 * scrollbar appearing — and the container would run out before the stage
 * expected it to. The stage would then lift in the final frames and the page
 * behind it would show through as a black band under the film. Both heights are
 * now in the same unit, so they cannot drift apart.
 */
const TRACK_HEIGHT = '550dvh';

/**
 * Frame grid for the scrub, in seconds. The clip is **24fps** — it must match
 * the file, so it changes whenever the film does.
 *
 * The film is seeked *by frame*, not by an arbitrary time, and this is why the
 * end no longer stutters. A browser snaps any `currentTime` to a real frame; if
 * the target keeps moving by fractions of a frame — which is what overscroll
 * rubber-banding and trackpad inertia produce — it re-seeks constantly and can
 * land either side of the boundary, which reads as the picture twitching.
 * Quantising the target means a seek only happens when a *different frame* is
 * actually being asked for.
 */
const FRAME_SECONDS = 1 / 24;

/**
 * How far progress must fall back before the ends unlatch.
 *
 * At either extreme the film is pinned to a single frame and left alone. Coming
 * back out needs a slightly larger movement than going in, so a scroll position
 * sitting exactly on the boundary cannot flicker in and out of the latch — the
 * classic `0.999 → 1 → 0.998 → 1` oscillation.
 */
/**
 * Where `#contacts` lands: past the last entrance, with the final screen
 * assembled and still. See the effect in {@link ResumeScene}.
 */
const CONTACTS_PROGRESS = 0.995;

const LATCH_IN = 0.999;
const LATCH_OUT = 0.99;

const ALL_ACTORS: readonly SceneActor[] = [
  ...GREETING_ACTORS,
  ...TOOLS_ACTORS,
  ...EXPERIENCE_ACTORS,
  ...RECENT_ACTORS,
  ...FINALE_ACTORS,
];

/**
 * Uncover one column, line by line.
 *
 * `direction` is which way the mask travels and which way the line is offset
 * while it is still covered: `-1` opens left → right, `1` right → left.
 *
 * The mask and the lift are computed from the *same* eased value, so the line
 * finishes rising at the exact moment it finishes opening. Both are written
 * straight to the node — no state, no re-render.
 */
function revealLine(
  refs: Record<string, HTMLElement | null>,
  prefix: string,
  bands: readonly (readonly [number, number])[],
  progress: number,
  direction: -1 | 1,
): void {
  bands.forEach((range, index) => {
    const node = refs[`${prefix}-${String(index)}`];
    if (!node) return;

    const open = ease(band(progress, range[0], range[1]));
    // Hundredths of a percent: enough resolution that the edge of the mask
    // moves smoothly, few enough digits that the string is cheap to build.
    const covered = Math.round((1 - open) * 10000) / 100;
    node.style.clipPath =
      direction === -1
        ? `inset(-0.2em ${String(covered)}% -0.2em 0)`
        : `inset(-0.2em 0 -0.2em ${String(covered)}%)`;

    const rest = 1 - open;
    node.style.transform = `translate3d(${String(
      Math.round(rest * REVEAL_SHIFT_PX * direction * 100) / 100,
    )}px, ${String(Math.round(rest * REVEAL_RISE_PX * 100) / 100)}px, 0)`;
  });
}

/**
 * The résumé scene: one continuous, scroll-driven composition.
 *
 * ---------------------------------------------------------------------------
 * HOW IT WORKS
 * ---------------------------------------------------------------------------
 * A tall track with a `position: sticky` stage inside it. The stage does not
 * move — visually the screen is pinned — while the page scrolls past behind it,
 * and how far through the track we are *is* the progress, 0 → 1. Nothing is
 * hijacked, so the wheel, the trackpad, touch, the scrollbar and the keyboard
 * all drive it for free.
 *
 * That single number then drives everything:
 *
 *   **the face** — `video.currentTime = progress × duration`. The clip is
 *   paused and never plays itself; the visitor is scrubbing it. Turning the
 *   wheel really is turning her head.
 *
 *   **every block** — each is an "actor" with an entrance band and an exit band
 *   (see `data/resumeScene.ts`), and they overlap on purpose: the greeting is
 *   still leaving as the tools arrive, so the five states read as one move
 *   rather than five slides.
 *
 * ---------------------------------------------------------------------------
 * WHY NOTHING HERE USES REACT STATE
 * ---------------------------------------------------------------------------
 * Progress changes every frame. Writing it to state would re-render the whole
 * stage sixty times a second. Instead one animation frame reads the scroll,
 * computes each actor and writes `opacity` and `transform` straight to its
 * node — the only two properties that never trigger layout. The component
 * renders once.
 *
 * All content is placeholder; the choreography is real.
 */
export function ResumeScene() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const actorRefs = useRef<Record<string, HTMLElement | null>>({});
  /** The frame the film is currently showing. `-1` until the first seek. */
  const frameRef = useRef(-1);
  /** Which end, if either, the film is pinned to. */
  const latchRef = useRef<'start' | 'end' | null>(null);

  const setActor = useCallback(
    (id: string) => (element: HTMLElement | null) => {
      actorRefs.current[id] = element;
    },
    [],
  );

  const { trackRef } = useScrollScene(
    useCallback((progress: number) => {
      const video = videoRef.current;
      if (video?.duration) {
        // Never plays itself. Asserted every frame rather than once at mount,
        // because a stray gesture or a media key can start it.
        if (!video.paused) video.pause();

        // The last frame that actually decodes. `duration` itself is the end of
        // the last frame's *display*, not a seekable position: seeking there
        // makes some browsers report the clip ended and blank the picture.
        const lastFrame = Math.max(
          0,
          Math.floor((video.duration - 0.001) / FRAME_SECONDS),
        );

        // Latch at both ends, with hysteresis: it takes `LATCH_IN` to pin and a
        // move back past `LATCH_OUT` to release. A scroll position resting on
        // the boundary therefore cannot flip in and out, which is the
        // `0.999 → 1 → 0.998 → 1` oscillation that made the last frames twitch.
        const latched = latchRef.current;
        if (latched === 'end') {
          if (progress < LATCH_OUT) latchRef.current = null;
        } else if (latched === 'start') {
          if (progress > 1 - LATCH_OUT) latchRef.current = null;
        } else if (progress >= LATCH_IN) {
          latchRef.current = 'end';
        } else if (progress <= 1 - LATCH_IN) {
          latchRef.current = 'start';
        }

        // While latched the frame is a constant, so the guard below stops every
        // further write: no amount of extra wheel at either end touches the
        // film. Released, it goes straight back to following the scroll.
        const frame =
          latchRef.current === 'end'
            ? lastFrame
            : latchRef.current === 'start'
              ? 0
              : Math.min(
                  lastFrame,
                  Math.round((progress * video.duration) / FRAME_SECONDS),
                );

        // Only seek when a genuinely different frame is wanted.
        if (frame !== frameRef.current) {
          frameRef.current = frame;
          // Half a frame in, so the request lands inside the frame rather than
          // on its boundary, where rounding can pick the neighbour.
          video.currentTime = (frame + 0.5) * FRAME_SECONDS;
        }
      }

      // The two columns' masks. Driven here rather than through the actor
      // table because a `clip-path` is neither an opacity nor a transform, and
      // folding it into the generic actor would make that type mean two
      // things. Progress in, uncovered fraction out — no timer, so stopping the
      // scroll stops the reveal exactly where it is.
      revealLine(actorRefs.current, 'greeting-line-inner', LEFT_REVEAL, progress, -1);
      revealLine(actorRefs.current, 'greeting-right-inner', RIGHT_REVEAL, progress, 1);
      // Screen 2's two words, the same mechanic mirrored.
      revealLine(
        actorRefs.current,
        'tools-heading-left-inner',
        TOOLS_LEFT_REVEAL,
        progress,
        -1,
      );
      revealLine(
        actorRefs.current,
        'tools-heading-right-inner',
        TOOLS_RIGHT_REVEAL,
        progress,
        1,
      );
      // Screen 3's two words, the same mechanic again.
      revealLine(
        actorRefs.current,
        'exp-heading-left-inner',
        EXP_LEFT_REVEAL,
        progress,
        -1,
      );
      revealLine(
        actorRefs.current,
        'exp-heading-right-inner',
        EXP_RIGHT_REVEAL,
        progress,
        1,
      );
      // Screen 4's two years.
      revealLine(
        actorRefs.current,
        'recent-word-left-inner',
        RECENT_LEFT_REVEAL,
        progress,
        -1,
      );
      revealLine(
        actorRefs.current,
        'recent-word-right-inner',
        RECENT_RIGHT_REVEAL,
        progress,
        1,
      );
      // Screen 5's two words.
      revealLine(
        actorRefs.current,
        'finale-word-left-inner',
        FINALE_LEFT_REVEAL,
        progress,
        -1,
      );
      revealLine(
        actorRefs.current,
        'finale-word-right-inner',
        FINALE_RIGHT_REVEAL,
        progress,
        1,
      );

      for (const actor of ALL_ACTORS) {
        const node = actorRefs.current[actor.id];
        if (!node) continue;
        const { opacity, transform } = actorState(actor, progress);
        node.style.opacity = String(opacity);
        node.style.transform = transform;
        // Kept out of the hit-testing once it has faded, so an invisible block
        // cannot swallow a click meant for what is on screen.
        node.style.pointerEvents = opacity < 0.05 ? 'none' : 'auto';
      }
    }, []),
  );

  /**
   * `/resume#contacts` — jump straight to the last screen.
   *
   * ---------------------------------------------------------------------------
   * WHY THIS IS A SCROLL POSITION AND NOT `scrollIntoView`
   * ---------------------------------------------------------------------------
   * The contacts are not a block further down the document: they are a *state*
   * of one pinned stage, and which state you see is decided entirely by how far
   * through the track you are. `scrollIntoView` on any element inside the stage
   * would land on the stage itself — screen 1 — because that is where the
   * element physically is. So the jump computes the scroll offset for the
   * progress at which the final screen is assembled, and goes there.
   *
   * `CONTACTS_PROGRESS` sits just past the last entrance, where every element of
   * that screen is settled and nothing is still moving.
   *
   * Keyed on `location.key` as well as the hash, so pressing «Контакты» again
   * while already on this page re-runs the jump instead of doing nothing.
   */
  const location = useLocation();
  useEffect(() => {
    if (location.hash !== '#contacts') return;
    const track = trackRef.current;
    if (!track) return;

    // Two frames: one for the layout to settle after the route change, one for
    // the sticky stage to take its place, so the offset we compute is real.
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const current = trackRef.current;
        if (!current) return;
        const { top, height } = current.getBoundingClientRect();
        // The **same** reserve the hook uses — imported, not repeated. A
        // second copy of this number is how the jump silently lands on the
        // wrong screen the moment the hook's tail changes.
        const travel = Math.max(1, height - window.innerHeight * (1 + TAIL_FACTOR));
        window.scrollTo({
          top: window.scrollY + top + travel * CONTACTS_PROGRESS,
          behavior: 'smooth',
        });
      });
    });

    return () => {
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, location.key]);

  return (
    <div ref={trackRef} style={{ height: TRACK_HEIGHT }}>
      <section
        aria-label="Резюме"
        className="sticky top-0 h-dvh overflow-hidden bg-black"
      >
        {/* The face. Behind everything, centred, never playing on its own.
            ------------------------------------------------------------------
            `public/media/resume.mp4` is a **scrub master**, not the delivery
            file: re-encoded so that every frame is a keyframe. A normally
            encoded clip has keyframes every few seconds, so seeking to an
            arbitrary frame makes the browser decode everything back to the
            nearest one — and while it does, `readyState` falls to 1 and there
            is no frame to paint. That is the black flash. All-intra makes every
            seek a single frame decode.

            Current master: from `persona-video.MOV`, 1080p HEVC 24fps, 6.43s.
            Re-encoded to 720p H.264, constant 24fps, 154 frames / 154
            keyframes, 1.7 MB against the 3.0 MB source. Audio dropped — the
            element is muted.

            ⚠️ Replacing the film means re-running that encode *and* checking
            {@link FRAME_SECONDS} against its frame rate. Dropping a stock
            export in here brings the black flash straight back. */}
        <video
          ref={videoRef}
          src="/media/resume.mp4"
          /* The film sits 50px right of the stage — 200px, then back to 100,
             then to 50. A `translate` on the element, deliberately — **not** a
             change to `object-position`.
             Object-position would slide the picture inside a stationary box,
             which is a different crop: the same 200px would come off her
             instead of off the frame. Translating moves the whole rendered
             film, so the framing, the scale and the vertical position are
             exactly what they were; only where it sits on the stage changes.
             The section clips the overhang, and the strip it uncovers on the
             left is the page's own black. */
          className="absolute inset-0 size-full translate-x-[50px] object-cover"
          /* ------------------------------------------------------------------
             WHY 24% AND NOT 50%
             ------------------------------------------------------------------
             She is not centred in the source frame. Sampling the file's own
             pixels — brightness-weighted, since she is lit against black — puts
             her at 47.4% of the frame width through the whole of screen 1, with
             her silhouette spanning 31%–60%. Left of centre, and visibly so
             once the sides are cropped.

             `object-cover` on a 16:10 viewport scales the 16:9 clip by height
             and crops 160px off the width. `object-position` chooses *where*
             that crop is taken, so shifting it to 24% slides the visible window
             left, which moves her right, onto the screen's centre line. The
             clip itself is untouched: same file, same aspect, no stretch — only
             which part of it is on screen.

             ⚠️ This is exact on a 16:10 window and drifts a little on other
             aspect ratios; on a window wider than 16:9 there is no horizontal
             crop left to shift and it does nothing at all. Truly centring her
             at every aspect would mean re-framing the export.

             The 35% is vertical and only bites when the window is wider than
             16:9; it keeps her face out of the top crop. Left as it was.
             ------------------------------------------------------------------ */
          /* Grade, not a re-encode: the file on disk is untouched.
             `brightness` lifts her, `contrast` puts the black back down so the
             frame does not go milky, and a trace of `saturate` stops the lift
             washing the colour out.
             Measured on the file's own pixels at 192×108: her skin reads 104.6
             → 124.3 average luma, while the frame's overall mean *falls* 15.1 →
             13.1 — brighter subject, darker surround, which is the point. Not a
             single pixel clips to white at this setting; 1.35 was tried and
             starts to flatten the highlights on her cheek. */
          style={{
            objectPosition: '24% 35%',
            filter: 'brightness(1.25) contrast(1.08) saturate(1.05)',
          }}
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
        />

        {/* A wash over the film, so white type holds against a lit face.
            Lightened along with the grade above — it used to put 45% black over
            her centre, which was half of why the picture read as dull. The type
            no longer depends on it: every line carries its own shadow. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/22 to-black/70"
        />

        <div className={cn(PAGE_INSET, 'relative h-full')}>
          {/* ------------------------------------------------------------- */}
          {/* 1 — the headline, over the film                                */}
          {/* ------------------------------------------------------------- */}
          {/* Deliberately **not** confined to the dark left margin: the block
              is wide enough that the last lines run onto her, which is the
              composition Angela asked for. It sits above the film and above the
              wash, and carries its own shadow so the strokes hold over a lit
              cheek as well as over black — the wash alone cannot do that once
              type is allowed onto the face.

              Each line travels in from the left, one beat behind the one above
              it, starting as soon as the scroll does. */}
          {/* `left-[6.5vw]` restates {@link PAGE_INSET} rather than inheriting
              it: an absolutely positioned child is laid out against its
              containing block's *padding box*, so the wrapper's `px-[6.5vw]`
              does not hold it — `left-0` put the type flush against the edge of
              the screen, off the guide the navigation and the grid share. */}
          <div className="pointer-events-none absolute top-[calc(15vh+40px)] left-[6.5vw] z-10 w-[min(58rem,84vw)]">
            <h1 className={SCENE_DISPLAY}>
              {GREETING_LINES.map((line, index) => (
                <Line
                  key={line}
                  text={line}
                  outerRef={setActor(`greeting-line-${String(index)}`)}
                  innerRef={setActor(`greeting-line-inner-${String(index)}`)}
                  direction={-1}
                />
              ))}
            </h1>
          </div>

          {/* The counterweight, mirrored: right guide, right-aligned, arriving
              from the right edge once the left column has landed. It too is
              allowed onto her rather than confined to the dark margin.

              The type is the **same clamp as the headline**, character for
              character, and the leading matches too, so the two columns cannot
              end up different sizes at any viewport width.

              Its `top` is the *same expression* as the left column's rather
              than a value that happens to compute equal today. Identical top,
              identical type, identical leading: the two first lines share a
              baseline at every width, and no future change to one can quietly
              knock the other off it. */}
          <div className="pointer-events-none absolute top-[calc(15vh+40px)] right-[6.5vw] z-10 w-[min(46rem,62vw)] text-right">
            <p className={SCENE_DISPLAY}>
              {GREETING_LINES_RIGHT.map((line, index) => (
                <Line
                  key={line}
                  text={line}
                  outerRef={setActor(`greeting-right-${String(index)}`)}
                  innerRef={setActor(`greeting-right-inner-${String(index)}`)}
                  direction={1}
                />
              ))}
            </p>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* 1 — the five buttons                                           */}
          {/* ------------------------------------------------------------- */}
          {/* The row is **one actor**: the five rise together as a single
              object, and its entrance is scroll progress like everything else
              on this stage — no timer, no visibility trigger. It is the first
              thing the visitor's scroll brings in, and it is settled before the
              headline starts arriving.

              Each button is a `span`, not a `button`: they are placeholders
              with nothing behind them, and a real `button` would be focusable
              and announced as a control that does nothing. `aria-disabled` says
              as much to assistive tech.

              `CONTROL_LARGE` is `CONTROL` one size up — same constant file,
              same shape string, only the type step and the padding differ, so
              these cannot drift from «Открыть проект». */}
          {/* Pinned 90px off the floor of the viewport, and **one row, always**:
              `flex-nowrap` here with `whitespace-nowrap` on the pill itself, so
              neither the row nor a label can break. The type step carries a low
              floor for the same reason — on a narrow window the five shrink
              rather than wrapping. */}
          <div
            ref={setActor('greeting-buttons')}
            className="absolute bottom-[90px] left-1/2 w-[min(78rem,94vw)] -translate-x-1/2 will-change-[opacity,transform]"
            style={{ opacity: 0 }}
          >
            <div className="flex flex-nowrap justify-center gap-[clamp(0.625rem,1.7vw,1.75rem)]">
              {/* No arrow: these lead nowhere yet, and the arrow is the part of
                  the control that promises they do. The labels render exactly
                  as they are written in the data — the `uppercase` that used to
                  sit here is gone, so there is no transform between the two. */}
              {GREETING_BUTTONS.map((item) => (
                <span
                  key={item.id}
                  role="presentation"
                  aria-disabled="true"
                  className={CONTROL_LARGE}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* 2 — the two words, then the glass under each                    */}
          {/* ------------------------------------------------------------- */}
          {/* The heading is **outside** the panel and at screen 1's own type
              size, unmasked the same way — «Программы» opening left to right,
              «Нейросети» right to left. Same mechanic, same easing, mirrored,
              which is what makes the second screen read as a continuation of
              the first rather than as a card layout.

              Each side is one column: word on top, glass beneath, the pair
              placed against the centre line so they sit either side of her. */}
          <ToolSide
            side="left"
            heading={SCENE_COPY.softwareLabel}
            headingOuterRef={setActor('tools-heading-left')}
            headingInnerRef={setActor('tools-heading-left-inner-0')}
            panelRef={setActor('tools-software')}
          >
            {/* One per row, eight rows. `items-start` so each tag hugs its own
                name while every tag still begins on the same vertical guide. */}
            <div className="flex w-full flex-col items-center gap-[clamp(0.4rem,0.8vw,0.75rem)]">
              {SOFTWARE_TOOLS.map((name) => (
                <ToolButton key={name} name={name} />
              ))}
            </div>
          </ToolSide>

          <ToolSide
            side="right"
            heading={SCENE_COPY.aiLabel}
            headingOuterRef={setActor('tools-heading-right')}
            headingInnerRef={setActor('tools-heading-right-inner-0')}
            panelRef={setActor('tools-ai')}
          >
            {/* A strict 8 × 2: both columns are stacked one name per row with
                `items-start`, and the row rhythm is a single `gap`, so the two
                columns line up across as well as down. `items-start` is what
                keeps every tag on its column's vertical guide — a wrapping flow
                would let a short name sit beside a long one and break the left
                edge up. */}
            <div className="grid w-full grid-cols-2 gap-x-[clamp(0.5rem,1.1vw,1rem)]">
              {AI_TOOLS.map((column, columnIndex) => (
                <div
                  key={columnIndex === 0 ? 'left' : 'right'}
                  className="flex flex-col gap-[clamp(0.4rem,0.8vw,0.75rem)]"
                >
                  {column.map((name) => (
                    <ToolButton key={name} name={name} />
                  ))}
                </div>
              ))}
            </div>
          </ToolSide>

          {/* ------------------------------------------------------------- */}
          {/* 3 & 4 — the work, around the face                              */}
          {/* ------------------------------------------------------------- */}
          {/* Two 2 × 2 grids of identical squares, one either side of her, both
              measured from the centre line by the same {@link FACE_CLEARANCE_PX}
              as the tool panels — so the composition is symmetric about *her*
              rather than about the window, at any width.

              Each side is **one actor**, so all eight arrive together: with a
              single transform there is nothing for a stagger to creep into.
              They come in on the turn of her head — see `PLATES_ENTER` in
              `data/resumeScene.ts` for where that moment is in the film.

              ⚠️ Empty by design. Angela is sending the content; each square is
              numbered so an unfilled one cannot be mistaken for finished. */}
          {/* The screen's two words, on screen 2's guides and with screen 2's
              mechanic — one shared band, so «опыт работы» and «2012–2022» open
              together, mirrored. The cards follow once both are open. */}
          {EXPERIENCE_HEADINGS.map((word, index) => (
            <ToolSide
              key={word}
              side={index === 0 ? 'left' : 'right'}
              heading={word}
              headingOuterRef={setActor(`exp-heading-${index === 0 ? 'left' : 'right'}`)}
              headingInnerRef={setActor(
                `exp-heading-${index === 0 ? 'left' : 'right'}-inner-0`,
              )}
            />
          ))}

          {(['left', 'right'] as const).map((side, sideIndex) => (
            <div
              key={side}
              ref={setActor(`plates-${side}`)}
              className={cn(
                'absolute top-[calc(50%+110px)] grid w-[min(33.5rem,34.9vw)] -translate-y-1/2 grid-cols-2 gap-[clamp(1rem,1.9vw,1.75rem)] will-change-[opacity,transform]',
                // On the navigation's own guides: the logo's left edge and the
                // right edge of «Контакты» both sit at `PAGE_INSET`, measured.
                side === 'left' ? 'left-[6.5vw]' : 'right-[6.5vw]',
              )}
              style={{ opacity: 0 }}
            >
              {EXPERIENCE.slice(
                sideIndex * PLATES_PER_SIDE,
                sideIndex * PLATES_PER_SIDE + PLATES_PER_SIDE,
              ).map((entry) => (
                <ExperienceCard key={entry.id} entry={entry} />
              ))}
            </div>
          ))}

          {/* ------------------------------------------------------------- */}
          {/* 4 — the recent years, and two larger cards                     */}
          {/* ------------------------------------------------------------- */}
          {/* Same guides and the same mirrored mask as every other pair of
              display words in the scene. The cards ride the same band, so the
              year and the card under it arrive together.

              ⚠️ Both cards are placeholders — see `RECENT_EXPERIENCE`. */}
          {RECENT_YEARS.map((year, index) => (
            <ToolSide
              key={year}
              side={index === 0 ? 'left' : 'right'}
              heading={year}
              headingOuterRef={setActor(`recent-word-${index === 0 ? 'left' : 'right'}`)}
              headingInnerRef={setActor(
                `recent-word-${index === 0 ? 'left' : 'right'}-inner-0`,
              )}
            />
          ))}

          {RECENT_EXPERIENCE.map((entry, index) => (
            <div
              key={entry.id}
              ref={setActor(`recent-card-${index === 0 ? 'left' : 'right'}`)}
              className={cn(
                // Under the year, on the same guide, and stopping short of her
                // face — the same 474px of clear space the eight cards use.
                'absolute top-[calc(15vh+40px+9.5rem)] w-[min(29rem,32vw)] will-change-[opacity,transform]',
                index === 0 ? 'left-[6.5vw]' : 'right-[6.5vw]',
              )}
              style={{ opacity: 0 }}
            >
              <ExperienceCard entry={entry} variant="wide" />
            </div>
          ))}

          {/* ------------------------------------------------------------- */}
          {/* 5 — freelance, and how to reach her                            */}
          {/* ------------------------------------------------------------- */}
          {/* Two words on the scene's usual guides and mask, then the panel,
              the four destinations and the download — each a beat later, so the
              screen assembles top-down rather than all at once. */}
          {FINALE_WORDS.map((word, index) => (
            <ToolSide
              key={word}
              side={index === 0 ? 'left' : 'right'}
              heading={word}
              headingOuterRef={setActor(`finale-word-${index === 0 ? 'left' : 'right'}`)}
              headingInnerRef={setActor(
                `finale-word-${index === 0 ? 'left' : 'right'}-inner-0`,
              )}
            />
          ))}

          {/* One row, two columns, `items-center`.
              ------------------------------------------------------------------
              Both columns are children of the same flex row, aligned to its
              top, so the panel's top edge sits on the first contact's line.

              The panel is then nudged down by exactly the distance the phone
              glyph sits below that line: the icon is 18px inside a line box of
              `1lh`, so the gap above it is `(1lh - 18px) / 2`. Giving the
              wrapper the rows' own type step makes its `1lh` *the rows'* line
              height, so the expression stays exact as the clamp moves with the
              viewport — measured 3.47px at 1440, and it recomputes itself
              rather than being a number to re-tune.

              The row spans the full guide-to-guide width and is
              `pointer-events-none`, so the empty middle over her face cannot
              swallow a click; each column turns pointer events back on. */}
          <div className="pointer-events-none absolute top-[calc(15vh+40px+9.5rem)] right-[6.5vw] left-[6.5vw] flex items-start justify-between">
            {/* The freelance panel — the same card and glass as Tanuki's, but
              wider than the 29rem it used to share with the contacts column.
              ------------------------------------------------------------------
              The width is doing the work of the height. Four paragraphs at the
              old measure ran to sixteen lines and pushed the card 53px *into*
              the logo marquee below it; the same words across 40rem take
              eleven and clear it. Widening rather than shrinking the type is
              deliberate — the type step is shared with the rest of the résumé,
              and this card has no reason to be the one set smaller.

              The row is `justify-between`, so the extra width comes out of the
              empty middle over the photograph; the contacts column keeps its
              own 29rem on the right guide. */}
            <div
              ref={setActor('finale-card')}
              className="pointer-events-auto mt-[calc((1lh-1.125rem)/2)] w-[min(46rem,43vw)] text-[clamp(0.875rem,1.05vw,1.0625rem)] will-change-[opacity,transform]"
              style={{ opacity: 0 }}
            >
              <ExperienceCard entry={FREELANCE} variant="wide" dense />
            </div>

            {/* The four destinations, on the right guide and 100px under the
              word, as asked. Each row is one link — icon and value together —
              so the whole line is the target rather than just the glyph.

              `CONTACT_LINKS` is the header rail's own list: one set of
              destinations for the whole site. ⚠️ Three of the four are still
              placeholders (see `data/contact.ts`); only the email is real.

              The `qr` slot on each link is reserved and unused — a QR code can
              be added later as one more element in this row, without
              re-laying-out the block. */}
            <div
              ref={setActor('finale-contacts')}
              className="pointer-events-auto w-[min(29rem,32vw)] will-change-[opacity,transform]"
              style={{ opacity: 0 }}
            >
              <ul className="flex flex-col items-end gap-[clamp(0.75rem,1.2vw,1.1rem)]">
                {CONTACT_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      {...(link.external
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                      className="group flex items-center gap-[0.85em] text-[clamp(0.875rem,1.05vw,1.0625rem)] font-light text-content-body/75 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-content-strong"
                    >
                      <ContactGlyph icon={link.icon} />
                      <span>{link.display ?? link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>

              {/* The download sits in the same column as the rows above it and
                one list-gap below the last of them — the same interval the
                contacts keep between themselves, not a larger one. Its own
                actor, so it still arrives a beat after the list. */}
              {/* The download follows the e-mail in the same column, with a gap
                a little wider than the one between contacts — enough to read as
                the end of the list rather than a fifth entry, not so wide that
                it becomes a separate block. Its own actor, so it still arrives
                a beat after the rows. */}
              <div
                ref={setActor('finale-cta')}
                className="mt-[clamp(1.35rem,2.15vw,2rem)] flex justify-end will-change-[opacity,transform]"
                style={{ opacity: 0 }}
              >
                <ResumeCta />
              </div>
            </div>
          </div>

          {/* The client strip, near the floor and the full width of the stage —
              clear of the download button above it. Its own component, so
              swapping the placeholders for PNGs touches nothing here.
              ------------------------------------------------------------------
              It sat at 90px and has been dropped to 20px, which is 70px lower
              rather than the 100 asked for: the stage is exactly one viewport
              tall, so 90px was all the floor there was under it, and a further
              30 would have taken the marks off the bottom edge. Everything else
              about the strip — width, height, speed, contents — is untouched. */}
          <div
            ref={setActor('finale-marquee')}
            // Between the navigation's own outer edges: the logo starts on
            // `PAGE_INSET` and «Контакты» ends on it, so the same inset here
            // makes the strip span exactly that width at any viewport. The
            // marquee clips its own overflow, so marks leave at those edges.
            className="absolute right-[6.5vw] bottom-[20px] left-[6.5vw] will-change-[opacity,transform]"
            style={{ opacity: 0 }}
          >
            <LogoMarquee />
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * The résumé download — screen 5 only, and only once in the whole scene.
 *
 * `CONTROL` and `CONTROL_ARROW` are the *same* constants «Открыть проект» uses,
 * imported rather than copied — border, radius, padding, type, blur, hover and
 * the arrow's travel are one definition, so the two can never drift apart. Only
 * the label differs.
 *
 * An anchor, not a button: it fetches a file, and `download` is what makes the
 * browser save it instead of navigating.
 */
function ResumeCta() {
  return (
    <a href={SCENE_COPY.ctaHref} download className={CONTROL}>
      <span>{SCENE_COPY.cta}</span>
      <ArrowIcon />
    </a>
  );
}

/**
 * One line of a column, in two layers.
 *
 * The split is what keeps two mechanisms from writing the same property:
 *
 * - **outer** is the scene actor. It carries the line off again when screen 1
 *   hands over, and nothing else touches it;
 * - **inner** is the reveal — the mask and the small settling lift, both driven
 *   from scroll progress by {@link revealLine}.
 *
 * The starting `clip-path` is inline so the line is covered on the very first
 * paint, before the animation frame has run once.
 */
function Line({
  text,
  outerRef,
  innerRef,
  direction,
}: {
  readonly text: string;
  readonly outerRef: (element: HTMLElement | null) => void;
  readonly innerRef: (element: HTMLElement | null) => void;
  readonly direction: -1 | 1;
}) {
  return (
    <span ref={outerRef} className="block will-change-[opacity,transform]">
      <span
        ref={innerRef}
        className="block will-change-[transform,clip-path] [text-shadow:0_2px_18px_rgb(0_0_0/0.55),0_0_60px_rgb(0_0_0/0.35)]"
        style={{
          clipPath:
            direction === -1
              ? 'inset(-0.2em 100% -0.2em 0)'
              : 'inset(-0.2em 0 -0.2em 100%)',
        }}
      >
        {text}
      </span>
    </span>
  );
}

/** One contact mark, at the size the résumé's rows use. */
function ContactGlyph({ icon }: { readonly icon: ContactIcon }) {
  const Glyph = CONTACT_GLYPHS[icon];
  return (
    <span className="shrink-0 text-content/50 transition-colors duration-300 group-hover:text-content-strong">
      <Glyph size={18} strokeWidth={1.5} />
    </span>
  );
}

function ArrowIcon() {
  return (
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
  );
}

function ToolSide({
  side,
  heading,
  headingOuterRef,
  headingInnerRef,
  panelRef,
  children,
}: {
  readonly side: 'left' | 'right';
  readonly heading: string;
  readonly headingOuterRef: (element: HTMLElement | null) => void;
  readonly headingInnerRef: (element: HTMLElement | null) => void;
  /** Omit both to render the word alone — screen 3 has no list under it. */
  readonly panelRef?: (element: HTMLElement | null) => void;
  readonly children?: React.ReactNode;
}) {
  const isLeft = side === 'left';

  return (
    <div
      className={cn(
        // The same `top` expression as screen 1's headline, not a value that
        // happens to compute equal today: «Программы» starts on the line
        // «Привет, я» starts on, and «Нейросети» on «Создаю»'s, at any height.
        //
        // `w-fit` + `items-center` is what centres the buttons **on the word**:
        // the column shrinks to whichever of the two is wider, and both are
        // then centred inside it, so the group and its heading share one
        // vertical axis by construction rather than by a matched pair of
        // offsets that could drift.
        'absolute top-[calc(15vh+40px)] flex w-fit flex-col items-center',
        // Symmetric to the *viewport*, on the site's own guides: the block's
        // outer edge — heading or buttons, whichever is wider, since the column
        // is `w-fit` — sits `PAGE_INSET` from its side. Left and right are the
        // same number, so the two are mirrored by construction.
        isLeft ? 'left-[6.5vw]' : 'right-[6.5vw]',
      )}
    >
      {/* The word, outside the glass and at screen 1's exact type size — the
          same clamp, weight and tracking, so the two screens are one voice.
          `font-sans` is load-bearing: the global heading rule points at
          `--font-display`, whose family is not installed, so an unqualified
          heading falls back to Times New Roman. */}
      <h3
        className={cn(
          SCENE_DISPLAY,
          'mb-[clamp(1rem,1.8vw,1.75rem)] whitespace-nowrap',
          isLeft ? 'text-left' : 'text-right',
        )}
      >
        <Line
          text={heading}
          outerRef={headingOuterRef}
          innerRef={headingInnerRef}
          direction={isLeft ? -1 : 1}
        />
      </h3>

      {/* No card around the list. Each name is a standalone control in screen
          1's own `CONTROL_LARGE` — same constant, so the two screens share one
          button, not two that resemble each other. This wrapper exists only to
          carry the group's scroll animation.

          Screen 3 passes no children: there the word stands alone above the
          cards, which are positioned separately. */}
      {children !== undefined && (
        <div
          ref={panelRef}
          // ---------------------------------------------------------------
          // THE BLOCK IS AS WIDE AS THE WORD ABOVE IT
          // ---------------------------------------------------------------
          // «Нейросети» measures 4.7× its own font size, so the block is that
          // multiple of the heading's clamp — every stop scaled by 4.7. It
          // therefore tracks the word at any viewport width instead of matching
          // it at one and drifting everywhere else. Measured: 356.7px against the
          // word's 357px at 1440.
          className="flex w-[clamp(8.93rem,24.77vw,23.03rem)] flex-col items-center will-change-[opacity,transform]"
          style={{ opacity: 0 }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * One tool name — screen 1's button, reused.
 *
 * `CONTROL_LARGE` is the exact constant the five discipline buttons use, so
 * shape, border, radius, fill, blur, type, hover and press are one definition
 * across both screens. A `span`, not a button: these name tools, they do not do
 * anything, and a real control that goes nowhere would be announced as one.
 */
function ToolButton({ name }: { readonly name: string }) {
  return (
    <span
      role="presentation"
      aria-disabled="true"
      // ---------------------------------------------------------------
      // ONE WIDTH FOR ALL TWENTY-FOUR
      // ---------------------------------------------------------------
      // Every stop is exactly half of the block's own clamp less half the
      // column gap — which is, by definition, the width of a column in the
      // «Нейросети» grid. So a «Программы» button is the same width as a
      // «Нейросети» button at any viewport, not merely at one. Nothing here is
      // sized to its label.
      className={cn(CONTROL_LARGE, 'w-[clamp(4.215rem,11.835vw,11.015rem)]')}
    >
      {name}
    </span>
  );
}
