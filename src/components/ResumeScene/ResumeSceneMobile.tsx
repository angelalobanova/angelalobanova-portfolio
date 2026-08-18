import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { LogoMarquee } from '@/components/LogoMarquee';
import { CONTACT_LINKS } from '@/data/contact';
import { EXPERIENCE, FREELANCE, RECENT_EXPERIENCE } from '@/data/resumeExperience';
import {
  AI_TOOLS,
  EXPERIENCE_HEADINGS,
  FINALE_WORDS,
  GREETING_BUTTONS,
  GREETING_LINES,
  GREETING_LINES_RIGHT,
  SCENE_COPY,
  SOFTWARE_TOOLS,
} from '@/data/resumeScene';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { TAIL_FACTOR, useScrollScene } from '@/hooks/useScrollScene';
import { CONTROL, CONTROL_ARROW, CONTROL_LARGE } from '@/styles/controls';
import { PAGE_INSET } from '@/styles/layout';
import type { ContactIcon } from '@/types';
import { cn } from '@/utils';

import { CONTACT_GLYPHS } from '../ContactRail/contactGlyphs';
import { ExperienceCard } from './ExperienceCard';

/**
 * How much scroll each state of the scene is given, as a share of the viewport.
 *
 * The track's height is this multiplied by the number of states, plus the one
 * screen the sticky stage itself occupies. So the track is *derived* — adding a
 * job to `EXPERIENCE` lengthens the scene by exactly one slot and nothing has to
 * be re-tuned by hand.
 *
 * 60% of a screen per state is the reading pace: long enough that a card is not
 * gone before it has been read, short enough that flicking through the whole CV
 * is a few seconds of scrolling rather than a chore.
 */
const SLOT_DVH = 60;

/**
 * Frame grid for the scrub, in seconds. **The clip is 24fps — this must match
 * the file**, exactly as on desktop: `public/media/resume.mp4` is an all-intra
 * re-encode at a constant 24fps, and replacing the film means checking this
 * number against the new one.
 *
 * Seeking *by frame* rather than to an arbitrary time is what stops the picture
 * twitching. A browser snaps any `currentTime` to a real frame, so a target that
 * keeps moving by fractions of a frame — which is what touch inertia produces —
 * re-seeks constantly and can land either side of a boundary.
 */
const FRAME_SECONDS = 1 / 24;

/** How far a state rises as it arrives, and continues as it leaves. */
const STATE_TRAVEL_PX = 26;

/**
 * How much of a slot each state spends fading, in slot units.
 *
 * `0.34` of a 60dvh slot is about 165px of scrolling on a 390px phone: a
 * crossfade you can see happening rather than a cut.
 */
const FADE = 0.34;

/**
 * How far a state's fade reaches into its neighbours' slots.
 *
 * This is what makes the scene a *dissolve* instead of a slideshow. Without it
 * a state would reach zero at the exact pixel the next one leaves zero, and
 * there would be a moment with nothing on screen at every boundary.
 */
const OVERLAP = 0.22;

/**
 * Drives one frame of the film from a 0 → 1 scroll progress.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS NOT IMPORTED FROM `ResumeScene`
 * ---------------------------------------------------------------------------
 * It is the same mechanic, and the honest thing would normally be one function
 * used twice. Lifting it out of the desktop scene means editing the desktop
 * scene — and the whole premise of the mobile work is that the approved desktop
 * composition is not touched, including its internals. So the maths is restated
 * here, deliberately, and both copies name {@link FRAME_SECONDS} in their own
 * file so neither can be changed by accident from the other side.
 */
function scrubTo(
  video: HTMLVideoElement,
  progress: number,
  frameRef: { current: number },
): void {
  if (!video.duration) return;

  // Never plays itself. Asserted every frame rather than once at mount: a media
  // key, a stray gesture or iOS's own resume-on-visibility can start it.
  if (!video.paused) video.pause();

  // The last frame that actually decodes. `duration` is the end of the last
  // frame's *display*, not a seekable position — seeking there makes some
  // browsers report the clip ended and blank the picture.
  const lastFrame = Math.max(0, Math.floor((video.duration - 0.001) / FRAME_SECONDS));
  const frame = Math.min(
    lastFrame,
    Math.max(0, Math.round((progress * video.duration) / FRAME_SECONDS)),
  );

  // Only seek when a genuinely different frame is wanted.
  if (frame === frameRef.current) return;
  frameRef.current = frame;
  // Half a frame in, so the request lands inside the frame rather than on its
  // boundary, where rounding can pick the neighbour.
  video.currentTime = (frame + 0.5) * FRAME_SECONDS;
}

/** Eases in and out of a 0 → 1 ramp instead of arriving at a constant rate. */
function smoothstep(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

/**
 * How much of a slot the shared title spends fading, either side of a boundary.
 *
 * Only used where the word actually changes — see {@link titleAt}.
 */
const TITLE_FADE = 0.24;

/**
 * The word the one shared title should be showing, and how visible it is.
 *
 * ---------------------------------------------------------------------------
 * WHY THE TITLE IS NOT PART OF A STATE
 * ---------------------------------------------------------------------------
 * It was, and that was the bug. Each state rendered its own heading, so at every
 * boundary the DOM held two of them — «нейросети» above «нейросети», «опыт
 * работы» above «опыт работы» — each at half opacity and each carrying its own
 * layer's travel, one sliding up and the other up from below. That reads exactly
 * as a heading appearing twice and jittering.
 *
 * There is now one heading element for the whole scene. It never moves and it is
 * never re-created; only its text and its opacity are written. And it only fades
 * where the word *changes*: ten consecutive job states all say «опыт работы», so
 * across all of them the title is simply still.
 *
 * The word is chosen by nearest slot centre and the fade by distance from it, so
 * both are pure functions of progress — the same scroll position always produces
 * the same title, scrolling up or down, fast or slow, with no state of its own to
 * get out of step.
 */
function titleAt(
  labels: readonly string[],
  progress: number,
): { text: string; opacity: number } {
  const count = labels.length;
  const position = progress * count;
  const active = Math.min(count - 1, Math.max(0, Math.floor(position)));
  const text = labels[active] ?? '';

  // Distance from this slot's centre, 0 at the middle and 0.5 at either edge.
  const distance = Math.abs(position - (active + 0.5));
  // The state being travelled towards. Past the ends there is nothing to hand
  // over to, so the title simply holds.
  const neighbour = position > active + 0.5 ? active + 1 : active - 1;
  const handover = labels[neighbour];

  if (handover === undefined || handover === text) {
    return { text, opacity: text === '' ? 0 : 1 };
  }

  // Fades to nothing exactly at the boundary — which is also where `active`
  // flips, so the text is only ever swapped while it is invisible.
  const opacity = smoothstep((0.5 - distance) / TITLE_FADE);
  return { text, opacity: text === '' ? 0 : opacity };
}

/**
 * How visible state `index` is at this progress, and which way it is travelling.
 *
 * ---------------------------------------------------------------------------
 * ONE SCREEN, N STATES
 * ---------------------------------------------------------------------------
 * Each state owns a slot of the track — state `i` owns `[i/n, (i+1)/n]` — and
 * `local` is where the scroll sits inside that slot. Two ramps decide the
 * opacity: one rising from the slot's start, one falling to its end, and the
 * smaller wins. Both are widened by {@link OVERLAP} into the neighbouring slots,
 * so consecutive states dissolve into each other and the screen is never empty.
 *
 * The two ends are special, and deliberately so:
 *
 * - the **first** state has no lead-in *ramp*: it is already fully open at
 *   progress 0. The screen the visitor lands on is the film's first frame and
 *   her name together — the greeting is the composition's rest state, not
 *   something the scroll has to earn. It still fades out into the second state
 *   on the usual band, so only its arrival is special.
 * - the **last** state has no fade-out. It is the end of the scene and holds.
 *
 * Returns the eased opacity and the signed travel: a state rises as it arrives
 * and keeps rising as it leaves, so the column reads as one thing moving up
 * through the screen rather than a stack of things blinking.
 */
function stateAt(
  index: number,
  count: number,
  progress: number,
): { opacity: number; y: number } {
  const slot = 1 / count;
  const local = (progress - index * slot) / slot;

  const isFirst = index === 0;
  const isLast = index === count - 1;

  const up = isFirst ? 1 : (local + OVERLAP) / FADE;
  const down = isLast ? 1 : (1 + OVERLAP - local) / FADE;

  const opacity = smoothstep(Math.min(up, down));
  // Below the halfway mark it is arriving (from below); past it, leaving
  // (upward). One expression, so entrance and exit cannot drift apart.
  const direction = local < 0.5 ? 1 : -1;
  return { opacity, y: (1 - opacity) * STATE_TRAVEL_PX * direction };
}

/**
 * The résumé on a phone: one screen, held, whose contents change with scroll.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS A SEPARATE COMPOSITION AND NOT THE SCENE, RESTYLED
 * ---------------------------------------------------------------------------
 * `ResumeScene` is a 550dvh track driving a frame-accurate video scrub, with
 * five screens assembled from absolutely positioned left/right *pairs* placed
 * either side of her face. Every position in it is a value chosen so two blocks
 * clear a face in the middle of a wide window. On a 375px screen there is no
 * middle: the two columns of every screen overlap, and the composition's premise
 * has nowhere to happen.
 *
 * ---------------------------------------------------------------------------
 * AND WHY IT IS NOT A PAGE EITHER
 * ---------------------------------------------------------------------------
 * The obvious phone answer — stack everything and let it scroll — was the
 * previous version, and it reads as what it is: a long document with a film at
 * the top. What is here instead keeps the desktop's *idea*, which is that the
 * résumé is a held screen the visitor drives, and re-cuts it for one column.
 *
 * There is exactly one track and exactly one sticky stage. The film sits in the
 * top of it and is scrubbed by the same progress from the first pixel to the
 * last. The introduction, the disciplines, the software, the neural tools, every
 * job, the freelance card, the contacts and the client strip are **states** of
 * that one stage: each owns a slot of the progress, and they dissolve into one
 * another in place. Nothing below the stage scrolls into view, because there is
 * nothing below the stage.
 *
 * Same words, same cards, same links — `ExperienceCard`, `LogoMarquee`,
 * `CONTROL`, `CONTROL_LARGE` and every list in `data/` are imported, not
 * re-implemented, so editing the copy still changes both compositions.
 *
 * Nothing here is reachable above the breakpoint, and it imports nothing from
 * `ResumeScene` — the desktop scene cannot be affected by anything written here.
 */
export function ResumeSceneMobile() {
  const location = useLocation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  /** One node per state, in the order they are rendered. */
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  /** The scene's single heading — see {@link titleAt}. */
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  /** The frame currently requested — see {@link scrubTo}. */
  const frameRef = useRef(-1);
  /** Each state's last painted opacity, so a repeat frame writes nothing. */
  const paintedRef = useRef<number[]>([]);
  /** The title's last painted word and opacity, for the same reason. */
  const titlePaintedRef = useRef<{ text: string; opacity: number }>({
    text: '',
    opacity: -1,
  });

  const prefersReducedMotion = usePrefersReducedMotion();
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  useEffect(() => {
    prefersReducedMotionRef.current = prefersReducedMotion;
  }, [prefersReducedMotion]);

  /* ---------------------------------------------------------------------- */
  /* The states                                                             */
  /* ---------------------------------------------------------------------- */

  /**
   * Every state of the scene, in the order the scroll walks through them.
   *
   * Built from the data rather than written out, so the scene's length follows
   * the CV: `EXPERIENCE` decides how many job states there are, and the track
   * height is derived from the total. The neural tools are split into two states
   * because sixteen pills is two screens' worth of reading, not one — the brief
   * for the phone is a comfortable grid, not a wall.
   */
  const states: readonly {
    readonly key: string;
    /**
     * The word shown in the one shared title — see {@link titleRef}.
     *
     * An empty string means no title for this state. Consecutive states that
     * share a word hold it perfectly still: the title element is never
     * re-rendered, never travels and only fades when the word actually changes,
     * which is what stops «нейросети» or «опыт работы» reading as two headings
     * sliding past each other at a boundary.
     */
    readonly label: string;
    readonly node: ReactNode;
  }[] = [
    {
      key: 'greeting',
      // The headline *is* the title of this state; a word above it would be a
      // second heading saying the same thing.
      label: '',
      node: (
        <>
          {/* Angela's line breaks, one string per line, exactly as on desktop —
              nothing about a width, a font or a translation can reflow them. */}
          <h1 className="font-sans text-[clamp(1.75rem,8.6vw,2.125rem)] leading-[1.08] font-light tracking-[-0.03em] text-content-strong">
            {GREETING_LINES.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>

          {/* The counterweight — desktop's right-hand column. Secondary by size
              and colour rather than by position, because on this screen there is
              no second column to put it in.

              Joined into one flowing sentence instead of desktop's five authored
              lines: those breaks balance a block set *against* a headline across
              a wide screen, and stacked under that headline on a phone they read
              as a list. The words are hers and unchanged — only where they break
              is not. */}
          <p className="mt-[0.9em] font-sans text-[clamp(1rem,4.4vw,1.1875rem)] leading-[1.3] font-light tracking-[-0.01em] text-pretty text-content/60">
            {GREETING_LINES_RIGHT.join(' ')}
          </p>
        </>
      ),
    },
    {
      key: 'disciplines',
      // The five pills name themselves; a word over them would be a caption.
      label: '',
      node: (
        <ul className="flex flex-wrap gap-2">
          {GREETING_BUTTONS.map((button) => (
            <li key={button.id}>
              <span
                role="presentation"
                aria-disabled="true"
                className={cn(CONTROL_LARGE, 'text-[0.8125rem]')}
              >
                {button.label}
              </span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: 'software',
      label: SCENE_COPY.softwareLabel,
      node: <ToolGrid names={SOFTWARE_TOOLS} />,
    },
    // Flattened first: the desktop's two arrays are its two printed columns, and
    // reading down one and then the other is not the order she wrote them in.
    //
    // Two states, one word. Both carry `aiLabel`, so the title holds still while
    // the grid beneath it dissolves from the first eight names to the second —
    // one heading, one continuous movement.
    {
      key: 'ai-1',
      label: SCENE_COPY.aiLabel,
      node: <ToolGrid names={AI_TOOLS.flat().slice(0, 8)} />,
    },
    {
      key: 'ai-2',
      label: SCENE_COPY.aiLabel,
      node: <ToolGrid names={AI_TOOLS.flat().slice(8)} />,
    },
    // One job per state, and one word over all of them. A square card is a
    // desktop constraint — eight of them have to sit either side of her face —
    // and at this width the `wide` variant is what makes a 300-character
    // description legible.
    //
    // The years are not repeated in the title: every card prints its own
    // company and dates, so a second copy above it would be the duplication
    // this pass exists to remove.
    ...EXPERIENCE.map((entry) => ({
      key: entry.id,
      label: EXPERIENCE_HEADINGS[0],
      node: <ExperienceCard entry={entry} variant="wide" dense />,
    })),
    ...RECENT_EXPERIENCE.map((entry) => ({
      key: entry.id,
      label: EXPERIENCE_HEADINGS[0],
      node: <ExperienceCard entry={entry} variant="wide" dense />,
    })),
    {
      key: 'freelance',
      // The one state with no room for a title: four paragraphs make this the
      // tallest card in the CV, and it needs the whole band. Nothing is lost —
      // the card's own first two lines are «фриланс» and «2026», which is
      // exactly what the title would have said.
      label: '',
      node: <ExperienceCard entry={FREELANCE} variant="wide" dense />,
    },
    {
      key: 'contacts',
      label: FINALE_WORDS[1],
      node: (
        <>
          {/* Left-aligned, unlike the desktop's right-aligned column: there the
              alignment puts the list on the right guide opposite the card. Here
              there is one guide. */}
          <ul className="pointer-events-auto flex flex-col gap-0.5">
            {CONTACT_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  {...(link.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  // `min-h-11`: on a phone this list is how she is contacted, and
                  // a text link at the desktop's line height is a 20px target.
                  className="group flex min-h-11 items-center gap-[0.85em] text-[0.9375rem] font-light text-content-body/75 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-content-strong"
                >
                  <ContactGlyph icon={link.icon} />
                  <span>{link.display ?? link.label}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="pointer-events-auto mt-5">
            <a href={SCENE_COPY.ctaHref} download className={cn(CONTROL, 'w-fit')}>
              <span>{SCENE_COPY.cta}</span>
              <ArrowIcon />
            </a>
          </div>
        </>
      ),
    },
    {
      key: 'clients',
      label: 'клиенты',
      node: (
        // Full bleed, so the marks travel off both edges. `-mx` cancels the
        // layer's own page inset rather than fighting it: the marquee clips its
        // own overflow and reads better without margins.
        <div className="-mx-[6.5vw]">
          <LogoMarquee />
        </div>
      ),
    },
  ];

  const count = states.length;
  /**
   * The words, in order, as a plain array the scroll callback can close over.
   *
   * Joined into one string for the dependency list: the labels are a function of
   * the data and change only when the CV does, but the array itself is rebuilt
   * on every render and would otherwise re-create the callback each time.
   */
  const labels = states.map((state) => state.label);
  const labelKey = labels.join('|');

  /* ---------------------------------------------------------------------- */
  /* Scroll                                                                 */
  /* ---------------------------------------------------------------------- */

  /**
   * One progress drives the whole screen.
   *
   * The film's frame and every state's opacity come from the *same* number, so
   * they are one movement rather than an animation and a page that happen to
   * share a scrollbar. `useScrollScene` is imported, not re-implemented: it is a
   * general hook with no knowledge of the desktop scene, so using it here
   * changes nothing there.
   *
   * Nothing in this callback re-renders. Per-frame values are written straight
   * to the nodes through refs, which is the house rule and also the only way a
   * scene of eighteen layers can hold 60fps.
   */
  const { trackRef } = useScrollScene(
    useCallback(
      (progress: number) => {
        const video = videoRef.current;
        // Reduced motion keeps the scene — it is the only way to read the CV —
        // but drops the travel and holds the film on its opening frame.
        const reduced = prefersReducedMotionRef.current;
        if (video && !reduced) scrubTo(video, progress, frameRef);

        layerRefs.current.forEach((node, index) => {
          if (!node) return;
          const { opacity, y } = stateAt(index, count, progress);
          const step = Math.round(opacity * 1000) / 1000;
          if (step === paintedRef.current[index]) return;
          paintedRef.current[index] = step;

          node.style.opacity = String(step);
          node.style.transform = reduced
            ? 'translate3d(0, 0, 0)'
            : `translate3d(0, ${String(y)}px, 0)`;
          // A layer that is fully out takes itself out of the hit-testing and
          // paint order entirely — eighteen stacked layers is a lot to composite
          // if they all stay live.
          node.style.visibility = step === 0 ? 'hidden' : 'visible';
        });

        // The one heading. Written last and independently of the layers: it does
        // not travel with them, so it holds perfectly still across every
        // boundary where the word does not change.
        const title = titleRef.current;
        if (title) {
          const { text, opacity } = titleAt(labelKey.split('|'), progress);
          const step = Math.round(opacity * 1000) / 1000;
          const painted = titlePaintedRef.current;

          if (painted.text !== text) {
            painted.text = text;
            title.textContent = text;
          }
          if (painted.opacity !== step) {
            painted.opacity = step;
            title.style.opacity = String(step);
            title.style.visibility = step === 0 ? 'hidden' : 'visible';
          }
        }
      },
      [count, labelKey],
    ),
  );

  /**
   * Show a frame before the visitor has scrolled anything.
   *
   * A paused `<video>` that has never been played renders nothing on some mobile
   * browsers — there is no decoded frame to paint. Seeking to the first one as
   * metadata arrives gives the element something to show, and it is the frame
   * the scrub would ask for at progress 0 anyway.
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prime = () => {
      video.pause();
      if (video.currentTime < FRAME_SECONDS) video.currentTime = FRAME_SECONDS / 2;
    };

    if (video.readyState >= 1) prime();
    video.addEventListener('loadedmetadata', prime);
    return () => {
      video.removeEventListener('loadedmetadata', prime);
    };
  }, []);

  /**
   * `/resume#contacts` lands on the contacts state.
   *
   * There is no element to scroll to any more — the contacts are a *position on
   * the track*, not a section — so the jump is computed from the same slot maths
   * the reveal uses: the middle of the contacts state's own slot. The desktop
   * scene keeps the same promise by jumping to its own progress 0.995.
   *
   * A frame is waited for because the track's height is `dvh`-based and is not
   * final until after the first paint.
   */
  useEffect(() => {
    if (location.hash !== '#contacts') return;

    const frame = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;

      const index = states.findIndex((state) => state.key === 'contacts');
      if (index < 0) return;

      const travel = Math.max(
        1,
        track.offsetHeight - window.innerHeight * (1 + TAIL_FACTOR),
      );
      const target = ((index + 0.5) / count) * travel;
      window.scrollTo({ top: track.offsetTop + target, left: 0 });
    });

    return () => {
      cancelAnimationFrame(frame);
    };
    // `states` is rebuilt every render and would restart this on each one; the
    // contacts state's position is a function of the data, which does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, location.key, count, trackRef]);

  return (
    /**
     * The track. Its only job is to be tall: one screen for the stage itself
     * plus one slot per state. Derived rather than typed in, so the scene cannot
     * fall out of step with its own contents.
     *
     * ⚠️ `dvh`, not `vh`, and for the same reason the desktop track is: the
     * stage is `h-dvh`, and if the two were measured in different units they
     * would disagree on any browser whose URL bar collapses — the stage would
     * lift in the last frames and the page would show through under it.
     */
    <div
      ref={trackRef}
      className="bg-black"
      style={{ height: `${String(100 + count * SLOT_DVH)}dvh` }}
    >
      <section
        aria-label="Резюме"
        className="sticky top-0 flex h-dvh flex-col items-center overflow-hidden pt-[6dvh]"
      >
        {/* A card, not a backdrop.
            ------------------------------------------------------------------
            On desktop the film is the stage — `inset-0`, `object-cover`, the type
            composed around her. That reading depends on a window wide enough to
            hold type beside a face; on a phone it produced one enormous
            photograph with the whole CV on top of it.

            So here she is an object on black: centred horizontally by the flex
            parent, with equal air either side by construction rather than by a
            pair of matched offsets.

            She occupies the **top** of the screen: `pt-[6dvh]` on the stage and
            `54dvh` here put her lower edge at exactly 60% of the viewport, which
            is what leaves the floor of the same screen free for the states.

            ⚠️ This measure is the *picture's* and nothing else's. The band below
            is positioned from the bottom and sized by its own type, so it is
            neither placed nor scaled relative to the film — changing this number
            moves the film and only the film. */}
        <video
          ref={videoRef}
          src="/media/resume.mp4"
          className="aspect-[5/8] h-[54dvh] max-w-[min(74vw,20rem)] shrink-0 rounded-[1.75rem] object-cover"
          // `object-cover` into a 5:8 box from a 16:9 source scales by height and
          // crops the width, so the vertical position does nothing and only the
          // horizontal matters. 47% is where the file's own pixels put her — see
          // the measurement in `ResumeScene` — which centres her in the crop
          // rather than in the frame.
          //
          // The grade is the desktop scene's, unchanged: the file on disk is
          // untouched and this is the same lift.
          style={{
            objectPosition: '47% 50%',
            filter: 'brightness(1.25) contrast(1.08) saturate(1.05)',
          }}
          // No `autoPlay`, no `loop`. The film has one driver — the scroll — and
          // a clip that also played itself would fight it every frame.
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
        />

        {/* The band every state is drawn in.
            ------------------------------------------------------------------
            One box, from just above the film's lower edge to just above the
            bottom of the screen, with every state stacked inside it and only one
            of them lit. Two things follow, and both are requirements:

            - a state cannot push another one down the page, because they are the
              same box. There is no document flow here to grow.
            - nothing can leave the screen. The band is bounded by the viewport
              on both sides, so a long card takes space from the black above it,
              never from below the fold.

            `pointer-events-none` on the band, restored on the few things that
            are really controls: eighteen stacked layers must not swallow a touch
            meant for the one that is lit. */}
        {/* ⚠️ The page inset lives on the *layers*, not here. An absolutely
            positioned child is laid out against its containing block's padding
            box, so `px` on this band and `inset-x-0` on a layer cancel out and
            the type runs to the edges of the screen. The desktop scene carries
            the same warning for the same reason. */}
        <div className="pointer-events-none absolute inset-x-0 top-[57dvh] bottom-[3dvh]">
          {/* The scene's one heading, and the only element outside the layers.
              ------------------------------------------------------------------
              Pinned to the band's top line and never moved: its text and its
              opacity are the only things the scroll writes, so ten consecutive
              job states share one motionless «опыт работы» instead of ten
              headings dissolving past each other. `titleAt` decides both.

              `h-9` is what the labelled layers reserve below — one value, so the
              title and the content under it cannot drift apart. */}
          <h2
            ref={titleRef}
            className={cn(
              PAGE_INSET,
              'absolute inset-x-0 top-0 h-9 font-sans text-[clamp(1.25rem,5.6vw,1.5rem)] leading-none font-light tracking-[-0.02em] text-content-strong will-change-[opacity]',
            )}
            style={{
              opacity: 0,
              visibility: 'hidden',
              textShadow: '0 2px 24px rgb(0 0 0 / 0.55)',
            }}
          />

          {states.map((state, index) => (
            <div
              key={state.key}
              ref={(node) => {
                layerRefs.current[index] = node;
              }}
              // Anchored to the **bottom** of the band with `min-h-full`, and
              // the pair is what guarantees nothing ever leaves the screen.
              //
              // A state shorter than the band is stretched to it, so with
              // `justify-start` its content begins on the band's top line — and
              // *every* such state therefore begins on the same line, whatever
              // its own height. That is what removes the jump between one job
              // card and the next: they differ by 18px of height and not one
              // pixel of position. A state taller than the band keeps its own
              // height and grows upward from the fixed bottom edge, over the
              // film, rather than off the bottom of the screen.
              //
              // `pt-9` matches the pinned title's height, and only the states
              // that have a word reserve it — the greeting and the freelance
              // card use the full band, which is exactly why the freelance card
              // fits and why the greeting still meets the film where it did.
              className={cn(
                PAGE_INSET,
                'absolute inset-x-0 bottom-0 flex min-h-full flex-col justify-start will-change-[opacity,transform]',
                state.label !== '' && 'pt-9',
              )}
              // The rest state, inline, so the first paint is already correct.
              //
              // The greeting is open and the rest are not, which is exactly what
              // `stateAt` returns at progress 0 — the two have to agree or the
              // screen would change on the first frame the callback runs. For
              // the greeting that matters most: it is what the visitor lands on,
              // so it must be there before any scroll, not one frame later.
              style={{
                opacity: index === 0 ? 1 : 0,
                visibility: index === 0 ? 'visible' : 'hidden',
                transform:
                  index === 0
                    ? 'translate3d(0, 0, 0)'
                    : `translate3d(0, ${String(STATE_TRAVEL_PX)}px, 0)`,
                // The words cross her shoulder on the first state and sit on
                // black on the rest; the shadow is the same device the desktop
                // scene uses for type over the film, and costs nothing where
                // there is no film behind it.
                textShadow: '0 2px 24px rgb(0 0 0 / 0.55)',
              }}
            >
              {state.node}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * A grid of tool names — the body of a state, with no heading of its own.
 *
 * Two columns at full width. The desktop's one fixed pill width — a fraction of
 * the «Нейросети» block — is dropped: it exists to make two panels align either
 * side of a face, and here there is one column of screen.
 *
 * The word above it belongs to the scene, not to this: see the single pinned
 * heading in {@link ResumeSceneMobile}.
 */
function ToolGrid({ names }: { readonly names: readonly string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2">
      {names.map((name) => (
        <li key={name}>
          <span
            role="presentation"
            aria-disabled="true"
            className={cn(CONTROL_LARGE, 'w-full text-[0.8125rem]')}
          >
            {name}
          </span>
        </li>
      ))}
    </ul>
  );
}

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
