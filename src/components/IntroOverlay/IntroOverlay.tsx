import { type ReactNode, type Ref, useImperativeHandle, useRef } from 'react';

import { INTRO_CONFIG } from '@/data/intro';
import { useIntroOverlay } from '@/hooks/useIntroOverlay';
import type { IntroConfig, IntroFadeStrategy, IntroPhase } from '@/types';
import { cn } from '@/utils';
import { secondsToCssDuration } from '@/utils/time';

import { IntroGate } from './IntroGate';

/**
 * Imperative handle, for GSAP work that needs DOM nodes rather than React
 * state. `skip()` is here so a future skip control can end the intro on demand.
 */
export interface IntroOverlayHandle {
  /** The overlay root. The element a GSAP exit timeline should target. */
  readonly root: HTMLDivElement | null;
  /** The film element. */
  readonly video: HTMLVideoElement | null;
  readonly phase: IntroPhase;
  /** Begins the exit immediately. */
  readonly skip: () => void;
}

export interface IntroOverlayProps {
  /** Defaults to `INTRO_CONFIG`. All timings come from here — never from props. */
  readonly config?: IntroConfig;
  /** Set `false` to bypass the intro. `onIntroComplete` still fires. */
  readonly enabled?: boolean;
  /** Fires when playback begins. */
  readonly onIntroStart?: () => void;
  /**
   * Fires as the exit *starts*. Mount the gallery here so it comes up beneath
   * the dissolving overlay — that overlap is what makes the exit a cross-fade.
   */
  readonly onIntroExit?: () => void;
  /** Fires once the overlay has finished leaving and is about to unmount. */
  readonly onIntroComplete?: () => void;
  /**
   * `'css'` (default) fades the overlay using the configured duration.
   * `'external'` paints no opacity, handing the exit visuals to GSAP while the
   * phase machine and its timings stay in charge.
   */
  readonly fadeStrategy?: IntroFadeStrategy;
  /** Extra content rendered above the film. */
  readonly children?: ReactNode;
  readonly className?: string;
  readonly ref?: Ref<IntroOverlayHandle>;
}

/**
 * Full-viewport intro overlay: the logo gate, optionally a film, then out.
 *
 * With `config.video` null — which is how the site currently ships — the mark
 * holds for `timings.logoHoldSeconds` and then dissolves straight into the
 * Projects Gallery. It is a timer, not a gate: nothing is clicked. With a film
 * configured it plays through once and the overlay dissolves when it ends.
 *
 * All lifecycle logic lives in `useIntroOverlay`; this component renders it.
 * Only `opacity` is animated, so the whole thing stays on the compositor.
 */
export function IntroOverlay({
  config = INTRO_CONFIG,
  enabled = true,
  onIntroStart,
  onIntroExit,
  onIntroComplete,
  fadeStrategy = 'css',
  children,
  className,
  ref,
}: IntroOverlayProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { phase, videoRef, videoHandlers, isActive, isAwaitingStart, skip } =
    useIntroOverlay({
      config,
      enabled,
      onIntroStart,
      onIntroExit,
      onIntroComplete,
    });

  useImperativeHandle(
    ref,
    () => ({
      get root() {
        return rootRef.current;
      },
      get video() {
        return videoRef.current;
      },
      phase,
      skip,
    }),
    [phase, skip, videoRef],
  );

  // Unmount once finished: a completed overlay must not sit in the tree holding
  // a decoded video frame.
  if (!isActive) return null;

  const { video } = config;
  const isLeaving = phase === 'fading-out';
  const usesCssFade = fadeStrategy === 'css';

  return (
    <div
      ref={rootRef}
      // Published for CSS and for GSAP selectors, so neither needs React state.
      data-intro-phase={phase}
      className={cn(
        'fixed inset-0 z-[var(--z-overlay)] overflow-hidden bg-black',
        className,
      )}
      style={{
        // Entrance and exit never coexist, so the CSS animation and the
        // transition cannot fight over `opacity`.
        ...(usesCssFade &&
          (isLeaving
            ? {
                opacity: 0,
                transition: `opacity ${secondsToCssDuration(
                  config.timings.fadeOutDurationSeconds,
                )} ${config.fadeOutEasing}`,
              }
            : {
                animation: `intro-fade-in ${secondsToCssDuration(
                  config.timings.fadeInDurationSeconds,
                )} ${config.fadeInEasing} both`,
              })),
        // Promote only for the exit; the entrance animation is promoted by the
        // compositor automatically. A permanently promoted full-screen layer
        // costs memory for nothing.
        willChange: isLeaving ? 'opacity' : undefined,
      }}
    >
      {video && (
        <video
          ref={videoRef}
          // `object-cover` fills the viewport while preserving the source
          // aspect ratio — the frame is scaled, never stretched. Framing is
          // controlled by `object-position`; see `data/intro.ts`.
          className="h-full w-full object-cover"
          style={{ objectPosition: config.videoObjectPosition }}
          // A `src` attribute overrides `<source>` children entirely, so it is
          // only set when there are no per-format sources to choose between.
          src={video.sources?.length ? undefined : video.src}
          // Covers the gap before the first frame decodes. The gate is opaque
          // over it until then, so it is a safety net rather than a picture.
          poster={video.poster?.src}
          width={video.width}
          height={video.height}
          aria-label={video.title}
          // No `autoPlay`: playback is started by the hook, from the visitor's
          // gesture. `preload="auto"` still buffers the file immediately, so
          // the film is usually ready the moment they click.
          muted
          playsInline
          preload="auto"
          loop={video.loop}
          controls={false}
          disablePictureInPicture
          // `playing` is the cue to lift the gate — it is the first event that
          // guarantees frames are actually being rendered.
          onPlaying={videoHandlers.onPlaying}
          onEnded={videoHandlers.onEnded}
          onError={videoHandlers.onError}
        >
          {video.sources?.map((source) => (
            <source key={source.src} src={source.src} type={source.type} />
          ))}
        </video>
      )}

      {/* Rendered whether or not there is a film. It is the entrance to the
          site, not the film's loading screen, and it moves on by itself. */}
      <IntroGate
        isVisible={isAwaitingStart}
        fadeOutDurationSeconds={config.timings.logoFadeOutDurationSeconds}
        fadeOutEasing={config.logoFadeOutEasing}
        logo={config.logo}
      />

      {children}
    </div>
  );
}
