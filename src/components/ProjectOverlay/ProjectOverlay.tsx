import gsap from 'gsap';
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { MediaItem } from '@/data/projectMedia';
import { SHOWCASE_MOTION, SHOWCASE_PANEL } from '@/data/showcase';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { GLASS_PANEL } from '@/styles/surfaces';
import type { ProjectShowcase } from '@/types';
import { cn } from '@/utils';

import { CloseButton } from './CloseButton';
import { MediaGallery } from './MediaGallery';
import { MediaViewer } from './MediaViewer';
import { ProjectBody, ProjectIdentity } from './ProjectHeader';
import { ProjectOverview } from './ProjectOverview';
import { ProjectTabs } from './ProjectTabs';
import { SectionGroups } from './SectionGroups';

export interface ProjectOverlayProps {
  readonly showcase: ProjectShowcase;
  readonly title: string;
  /** Drives the timeline. `false` reverses it; `onClosed` follows. */
  readonly open: boolean;
  /** Fires when the reverse finishes, so the caller can unmount. */
  readonly onClosed: () => void;
  /**
   * Asks the caller to close. The same function «Закрыть проект» calls — the
   * panel never closes itself, so there is exactly one closing path.
   */
  readonly onRequestClose: () => void;
  /**
   * The hero composition — character, background title and client logo. Slid
   * left, blurred and darkened as the panel opens. Everything in the
   * information column is deliberately *not* reachable from here.
   */
  readonly heroGroupRef: RefObject<HTMLElement | null>;
  /** The open/close control. Travels back to its resting place as it opens. */
  readonly buttonRef: RefObject<HTMLElement | null>;
  /** The information column, whose right edge the panel must clear. */
  readonly boundaryRef: RefObject<HTMLElement | null>;
}

/**
 * The floating glass showcase.
 *
 * ---------------------------------------------------------------------------
 * WHY THE PANEL IS REVEALED WITH `clip-path`, NOT A SLIDE OR A SCALE
 * ---------------------------------------------------------------------------
 * The brief is explicit that this must not read as a sliding div, and that it
 * should unfold *out of* a thin glass edge. Three ways to do that:
 *
 *   translate — the panel arrives from off-screen. That is precisely the
 *               "normal sliding div" being ruled out, and the edge would just
 *               be its leading border.
 *
 *   scaleX    — genuinely unfolds, but squashes the contents. Counter-scaling
 *               them fixes the geometry and ruins the type: text re-rasterises
 *               every frame and reads soft for the whole 1.15 s.
 *
 *   clip-path — the panel is already at full size, in its final position, with
 *               its contents laid out and sharp. An `inset()` opens from the
 *               right edge leftward, so the glass is *revealed* rather than
 *               moved. Nothing distorts, and the visible boundary really is a
 *               hard glass edge travelling across the artwork.
 *
 * `inset()` carries its own `round`, so the corner radius is animated with the
 * reveal instead of being clipped square by it.
 *
 * ---------------------------------------------------------------------------
 * WHY ONE TIMELINE, PLAYED AND REVERSED
 * ---------------------------------------------------------------------------
 * "Closing performs the complete reverse animation" is a specification that is
 * very easy to almost meet with a second timeline, and impossible to drift from
 * with `reverse()`. The hero recession, the button's travel, the edge, the
 * unfold and the content stagger are one score; closing plays it backwards.
 */
export function ProjectOverlay({
  showcase,
  title,
  open,
  onClosed,
  onRequestClose,
  heroGroupRef,
  buttonRef,
  boundaryRef,
}: ProjectOverlayProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const edgeRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  // Held in a ref so the timeline, which is built once, always calls the
  // current callback without being rebuilt when the caller re-renders.
  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  const prefersReducedMotion = usePrefersReducedMotion();

  // Mirrored into refs so the build effect can read the *current* intent
  // without taking them as dependencies — which would rebuild the timeline
  // mid-flight every time the visitor toggled it.
  const openRef = useRef(open);
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  useEffect(() => {
    openRef.current = open;
    prefersReducedMotionRef.current = prefersReducedMotion;
  }, [open, prefersReducedMotion]);

  /** The one place direction is applied, so both callers behave identically. */
  const drive = useCallback(
    (timeline: gsap.core.Timeline, isOpen: boolean, reduceMotion: boolean) => {
      if (reduceMotion) {
        // Honour the preference by arriving at the same end state instantly.
        timeline.progress(isOpen ? 1 : 0).pause();
        if (!isOpen) onClosedRef.current();
        return;
      }

      if (isOpen) {
        timeline.play();
        return;
      }

      // Reversing a timeline that never advanced fires `onReverseComplete` on
      // the spot; saying so explicitly is clearer than relying on that.
      if (timeline.progress() === 0) {
        onClosedRef.current();
        return;
      }
      timeline.reverse();
    },
    [],
  );

  const firstTab = showcase.tabs[0];
  const [activeTabId, setActiveTabId] = useState(firstTab?.id ?? '');
  /** The item being viewed full-size, or `null`. */
  const [viewedItem, setViewedItem] = useState<MediaItem | null>(null);
  const activeTab = showcase.tabs.find((tab) => tab.id === activeTabId) ?? firstTab;

  /**
   * A section opens at its top.
   *
   * ---------------------------------------------------------------------------
   * WHY THIS IS NEEDED AT ALL
   * ---------------------------------------------------------------------------
   * The media panel is one element whose *contents* are swapped when the tab
   * changes — it is never unmounted, and `scrollTop` belongs to the element
   * rather than to React. So a visitor who read «Каспийка» to the end and then
   * pressed «Твоя пицца» arrived at the same offset in a section they had not
   * seen, which for a short section is somewhere past its end.
   *
   * `useLayoutEffect` rather than `useEffect`: the reset lands before the
   * browser paints, so the new section never appears at the old offset for a
   * frame and then jumps.
   *
   * The dependency list is the whole safeguard against over-firing. It holds
   * the identity of what is being shown and nothing else, so an image
   * finishing, a PDF opening, a resize or any ordinary re-render leaves the
   * position exactly where the visitor put it. Only choosing a different
   * section — or a different project, if the overlay is ever reused for one —
   * moves it.
   *
   * The information column is deliberately left alone: it holds the tabs
   * themselves, and scrolling it under the cursor as a tab is pressed would
   * move the button out from under the pointer.
   */
  const mediaPanelRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    mediaPanelRef.current?.scrollTo({ top: 0, left: 0 });
  }, [activeTabId, showcase.projectSlug]);

  /* ---------------------------------------------------------------------- */
  /* Choreography                                                           */
  /* ---------------------------------------------------------------------- */

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const edge = edgeRef.current;
    const content = contentRef.current;
    if (!panel || !edge || !content) return;

    /**
     * Geometry is applied imperatively rather than held in state.
     *
     * Putting it in state meant it started `null`, which forced this effect to
     * bail on the first pass and build the timeline on a *later* render — by
     * which point `open` had not changed, so the effect that drives direction
     * never re-ran and the timeline sat fully built and completely still.
     * Measuring here removes the null phase entirely: the boundary element
     * belongs to the carousel and is already on screen, so nothing has to be in
     * the DOM first. One render, one timeline.
     */
    const applyGeometry = () => {
      const viewport = window.innerWidth;
      const mobile = viewport < SHOWCASE_PANEL.mobile.breakpointPx;

      // Parked clear of the primary navigation, so the two read as separate
      // layers rather than one covering the other.
      const nav = document.querySelector('[data-primary-nav]')?.getBoundingClientRect();

      /**
       * Two rules, chosen by width — see `SHOWCASE_PANEL.mobile` for why the
       * desktop one cannot simply be scaled down. Above the breakpoint every
       * figure below is exactly what it always was.
       */
      let left: number;
      let width: number;
      let top: number;
      let bottom: number;

      if (mobile) {
        left = SHOWCASE_PANEL.mobile.inlineInsetPx;
        width = viewport - SHOWCASE_PANEL.mobile.inlineInsetPx * 2;
        top = (nav?.bottom ?? 0) + SHOWCASE_PANEL.mobile.navGapPx;
        bottom = SHOWCASE_PANEL.mobile.bottomInsetPx;
      } else {
        const boundary = boundaryRef.current?.getBoundingClientRect();
        const right = viewport - SHOWCASE_PANEL.rightInsetPx;

        // Width leads; the clearance is a floor it may not cross. See the note
        // on `SHOWCASE_PANEL.leftGapPx` for why the brief's figures disagree.
        const floor = (boundary?.right ?? 0) + SHOWCASE_PANEL.leftGapPx;
        left = Math.max(right - viewport * SHOWCASE_PANEL.widthFraction, floor);
        width = right - left;
        top = Math.max(
          SHOWCASE_PANEL.blockInsetPx,
          (nav?.bottom ?? 0) + SHOWCASE_PANEL.navGapPx,
        );
        bottom = SHOWCASE_PANEL.blockInsetPx;
      }

      panel.style.left = `${String(left)}px`;
      panel.style.width = `${String(width)}px`;
      panel.style.top = `${String(top)}px`;
      // Written here rather than left to the JSX so the mobile inset can differ.
      // Above the breakpoint this assigns the same `blockInsetPx` the style prop
      // already carried, so the desktop box is unchanged to the pixel.
      panel.style.bottom = `${String(bottom)}px`;
      edge.style.left = `${String(left + width - SHOWCASE_PANEL.edgeWidthPx)}px`;
      edge.style.top = `${String(top)}px`;
      edge.style.bottom = `${String(bottom)}px`;
    };

    applyGeometry();
    window.addEventListener('resize', applyGeometry);

    const m = SHOWCASE_MOTION;
    const radius = '1.75rem';

    /**
     * A plain timeline, killed on cleanup — deliberately not a `gsap.context()`
     * with `revert()`.
     *
     * `revert()` restores every element this timeline ever touched to its
     * pre-tween inline styles, and under StrictMode's mount-cleanup-mount that
     * fires mid-play. It was wiping the button's parking offset and leaving the
     * hero, the edge and the panel at three unrelated points on the score.
     * `kill()` stops the tweens and leaves the DOM alone, so the rebuild picks
     * up from wherever things actually are.
     */
    const timeline = gsap.timeline({
      paused: true,
      defaults: { ease: 'power3.inOut' },
      onReverseComplete: () => {
        onClosedRef.current();
      },
    });

    /* Step 1 — the hero recedes. It never leaves; it goes behind. */
    const hero = heroGroupRef.current;
    if (hero) {
      timeline.fromTo(
        hero,
        { x: 0, filter: 'blur(0px) brightness(1)' },
        {
          x: -window.innerWidth * m.heroShiftFraction,
          filter: `blur(${String(m.heroBlurPx)}px) brightness(${String(m.heroBrightness)})`,
          duration: m.heroDurationSeconds,
        },
        0,
      );
    }

    /* The control travels back to its resting place in the information column —
       sharp and unblurred throughout, because it stays live. `to`, not `fromTo`:
       its start is the parking offset the carousel computed, and reversing has
       to put it back exactly there. */
    if (buttonRef.current) {
      timeline.to(buttonRef.current, { x: 0, y: 0, duration: m.heroDurationSeconds }, 0);
    }

    /* Step 2 — a 2 px glass edge, alone, before anything opens. */
    timeline.fromTo(
      edge,
      { scaleY: 0, opacity: 0 },
      { scaleY: 1, opacity: 1, duration: m.edgeDurationSeconds, ease: 'power2.out' },
      m.edgeAtSeconds,
    );

    /* Step 3 — the sheet unfolds leftward out of that edge. */
    timeline.fromTo(
      panel,
      { clipPath: `inset(0 0 0 100% round ${radius})` },
      {
        clipPath: `inset(0 0 0 0% round ${radius})`,
        duration: m.panelDurationSeconds,
        ease: 'power4.inOut',
      },
      m.panelAtSeconds,
    );

    timeline.to(
      edge,
      { opacity: 0, duration: m.edgeFadeSeconds, ease: 'power2.out' },
      m.panelAtSeconds + 0.1,
    );

    /* The contents settle once the glass has travelled most of its way.
       Targeted by attribute rather than by `children`: the tab rail now lives
       outside the scrolling box, so the blocks that should stagger are no
       longer siblings. */
    timeline.fromTo(
      content.querySelectorAll('[data-showcase-block]'),
      { opacity: 0, y: m.contentRisePx },
      {
        opacity: 1,
        y: 0,
        duration: m.contentDurationSeconds,
        ease: 'power3.out',
        stagger: m.contentStaggerSeconds,
      },
      m.contentAtSeconds,
    );

    timelineRef.current = timeline;
    drive(timeline, openRef.current, prefersReducedMotionRef.current);

    return () => {
      window.removeEventListener('resize', applyGeometry);
      timeline.kill();
      timelineRef.current = null;
    };
  }, [boundaryRef, buttonRef, drive, heroGroupRef]);

  /** Drive the one timeline whenever the caller changes direction. */
  useLayoutEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    drive(timeline, open, prefersReducedMotion);
  }, [drive, open, prefersReducedMotion]);

  if (!activeTab) return null;

  // The set the arrows step through, and where the open item sits in it.
  const viewableItems = activeTab.items.filter((item) => item.kind === 'image');
  const viewedIndex =
    viewedItem === null
      ? null
      : (viewableItems.findIndex((item) => item.src === viewedItem.src) ?? null);

  const panelIdFor = (tabId: string) => `showcase-panel-${showcase.projectSlug}-${tabId}`;
  const tabIdFor = (tabId: string) => `showcase-tab-${showcase.projectSlug}-${tabId}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[var(--z-modal)]"
      aria-hidden={!open}
    >
      {/* Step 2's glass edge. A hairline at the panel's right edge, standing
          alone for a beat before the sheet opens out of it. */}
      <div
        ref={edgeRef}
        aria-hidden="true"
        className="absolute rounded-full bg-white/45 shadow-[0_0_18px_2px_rgb(255_255_255/0.28)]"
        style={{
          bottom: SHOWCASE_PANEL.blockInsetPx,
          width: SHOWCASE_PANEL.edgeWidthPx,
          // `left` and `top` are set by the effect — see `applyGeometry`.
          willChange: 'transform, opacity',
        }}
      />

      <section
        ref={panelRef}
        aria-label={`${title} — материалы проекта`}
        className={cn(
          'pointer-events-auto absolute flex flex-col overflow-hidden',
          GLASS_PANEL,
        )}
        style={{
          bottom: SHOWCASE_PANEL.blockInsetPx,
          // `left`, `width` and `top` are set by the effect — see `applyGeometry`.
          willChange: 'clip-path',
        }}
      >
        {/* A single soft highlight along the top edge — the one thing that
            makes a flat translucent rectangle read as a sheet of glass. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />

        {/* The tab rail is a real header row of the panel, not the first item in
            the scroller: it sits outside the scrolling box entirely, so content
            passes *under* it and can never reach it. `pb` is the specified
            10px of clearance to whatever comes first below. */}
        <div ref={contentRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* The band now carries the dismissal alone. Navigation moved into
              the information column, where it is on screen whatever tab is
              open. */}
          <div
            data-showcase-block
            className="flex shrink-0 items-center px-[clamp(0.9rem,1.4vw,1.5rem)] pt-[clamp(0.9rem,1.4vw,1.5rem)] pb-[10px]"
          >
            <CloseButton onClose={onRequestClose} />
          </div>

          {/* Two regions, side by side. The left one is the project: it holds
              its width and never collapses, so the identity and the navigation
              are in the same place on every tab. Only the right one changes,
              and only the right one scrolls.

              Below `md` the same two regions stack, and the scrolling moves out
              here: one column, one scroller, read top to bottom — identity,
              sections, description, then the media. Two independently scrolling
              boxes stacked in a 700px-tall sheet would give each of them a few
              hundred pixels and a scrollbar of its own, which is the worst of
              both. Every class below is re-stated at `md`, so the desktop row
              is the row it always was. */}
          <div className="flex min-h-0 flex-1 flex-col gap-[clamp(1rem,2vw,2.25rem)] overflow-y-auto px-[clamp(0.9rem,1.4vw,1.5rem)] pb-[clamp(0.9rem,1.4vw,1.5rem)] md:flex-row md:overflow-y-visible">
            <div
              data-showcase-block
              // A fixed measure, not a grid fraction. The column carries a
              // fixed amount of text at a fixed type scale, so it wants a
              // measure — and pinning it here is what leaves the whole
              // remainder to the content, however wide the panel gets.
              //
              // Below `md` it is the full width of the sheet and scrolls with
              // the parent rather than inside itself.
              className="flex w-full shrink-0 flex-col overflow-y-visible md:w-[clamp(15rem,27vw,24rem)] md:overflow-y-auto"
            >
              <ProjectIdentity showcase={showcase} title={title} />

              {/* Navigation sits above the prose: a visitor should be able to
                  reach Чертежи or Фото without reading six paragraphs first.

                  A project can legitimately have no sections — project 02 is
                  currently its description alone — and an empty rail would
                  leave a gap where the pills belong. */}
              {activeTab !== undefined && (
                <div className="mt-[1.6em]">
                  <ProjectTabs
                    tabs={showcase.tabs}
                    activeId={activeTab.id}
                    onSelect={(id) => {
                      setViewedItem(null);
                      setActiveTabId(id);
                    }}
                    panelIdFor={panelIdFor}
                    tabIdFor={tabIdFor}
                  />
                </div>
              )}

              <div className="mt-[1.9em]">
                <ProjectBody showcase={showcase} />
              </div>
            </div>

            {/* The media region only exists when there is media. With no
                sections the information column is the whole panel, which is
                what a description-only project should look like. */}
            {activeTab !== undefined && (
              <div
                ref={mediaPanelRef}
                data-showcase-block
                id={panelIdFor(activeTab.id)}
                role="tabpanel"
                aria-labelledby={tabIdFor(activeTab.id)}
                tabIndex={0}
                // Below `md`: natural height under the text, scrolling with the
                // parent. `flex-none` matters — as a `flex-1` child of a column
                // it would be handed the leftover height and squeezed, which on
                // a section with thirty images is a 100px window.
                className="min-h-0 w-full min-w-0 flex-none overflow-y-visible md:w-auto md:flex-1 md:overflow-y-auto"
              >
                {activeTab.groups !== undefined ? (
                  // A section made of folders — see `SectionGroups`. Only
                  // project 02's «Тануки» takes this path.
                  <SectionGroups
                    groups={activeTab.groups}
                    tab={activeTab}
                    onOpen={setViewedItem}
                  />
                ) : activeTab.layout === 'overview' ? (
                  <ProjectOverview
                    items={activeTab.items}
                    transitionKey={activeTab.id}
                    onOpen={setViewedItem}
                  />
                ) : (
                  <MediaGallery
                    items={activeTab.items}
                    transitionKey={activeTab.id}
                    // Clips play where they sit; enlarging one would mean a
                    // second element decoding the same file.
                    onOpen={activeTab.layout === 'pair' ? undefined : setViewedItem}
                    layout={activeTab.layout}
                    columns={activeTab.columns}
                    featureRow={activeTab.featureRow}
                    featureColumns={activeTab.featureColumns}
                    videoColumns={activeTab.videoColumns}
                    cellFit={activeTab.cellFit}
                    uniformVideo={activeTab.uniformVideo}
                    tailFull={activeTab.tailFull}
                    videoFirst={activeTab.videoFirst}
                    ambientVideo={activeTab.ambientVideo}
                    videoControls={activeTab.videoControls}
                    rowPattern={activeTab.rowPattern}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Outside the panel on purpose — see the note in `MediaViewer`. */}
      {/* Images only — a clip plays where it sits and a PDF has its own
          viewer, so neither belongs in a stepping sequence. */}
      <MediaViewer
        items={viewableItems}
        index={viewedIndex}
        onNavigate={(next) => {
          setViewedItem(viewableItems[next] ?? null);
        }}
        onClose={() => {
          setViewedItem(null);
        }}
      />
    </div>
  );
}
