import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { INTRO_CONFIG } from '@/data/intro';
import type { IntroConfig, IntroPhase } from '@/types';
import { secondsToMs } from '@/utils/time';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * Drives the intro overlay's lifecycle.
 *
 * The intro is **automatic**. The mark appears, holds for
 * `timings.logoHoldSeconds`, and the site opens on its own. Nothing is clicked,
 * there is no control on screen, and there is no state in which a visitor is
 * left waiting for an interaction that was never signposted.
 *
 * ---------------------------------------------------------------------------
 * WHY IT IS A TIMER AND NOT A GESTURE
 * ---------------------------------------------------------------------------
 * It used to be gesture-gated: the logo was a button, and clicking it started a
 * film. That existed to solve autoplay — `play()` inside a click is never
 * refused. With `config.video` null there is no playback to permit, so the
 * gesture bought nothing and cost the visitor a step they had to guess at.
 *
 * A pointer or key press still moves things along early, as a courtesy for
 * someone who does not want to wait. It is not required, and nothing depends
 * on it: if no one touches anything, the timer fires regardless.
 *
 * ---------------------------------------------------------------------------
 * WHY THE GATE LIFTS ON `playing`, NOT ON A TIMER
 * ---------------------------------------------------------------------------
 * The obvious shape is: click → fade the logo → start the film. That reveals
 * whatever the decoder happens to have ready, which on a cold cache is a frozen
 * poster, and the film then appears to stutter into life.
 *
 * Instead the logo is held opaque until the element itself reports that frames
 * are rendering, and only then dissolves. The gate becomes its own preloader,
 * with no readiness heuristic to get wrong, and the film is always genuinely
 * moving when it is revealed.
 *
 * All orchestration lives here so `IntroOverlay` stays a presentational shell.
 *
 * Phase order: `awaiting-interaction` → `starting` → `playing` → `fading-out` →
 * `complete`. Phases may be skipped, the order is never violated, and
 * `complete` is terminal.
 */
export interface UseIntroOverlayOptions {
  /** Defaults to `INTRO_CONFIG`. Override in tests or for a variant intro. */
  readonly config?: IntroConfig;
  /** Set `false` to bypass the intro. Bypassing still fires `onIntroComplete`. */
  readonly enabled?: boolean;
  /** Fires once, when playback actually begins. Never fires if bypassed. */
  readonly onIntroStart?: () => void;
  /**
   * Fires once, the moment the exit begins — before the overlay has finished
   * fading.
   *
   * This is the cross-fade seam: mount the gallery here and it comes up
   * *underneath* the dissolving overlay, so the two pictures overlap. Waiting
   * for `onIntroComplete` instead would fade the film to black and then cut to
   * the gallery, which is a different, worse transition.
   */
  readonly onIntroExit?: () => void;
  /** Fires exactly once, after the exit finishes or the intro is bypassed. */
  readonly onIntroComplete?: () => void;
}

/** Media events the component must forward to its `<video>`. */
export interface IntroVideoHandlers {
  /** Fires when the decoder produces frames — the cue to lift the gate. */
  readonly onPlaying: () => void;
  readonly onEnded: () => void;
  readonly onError: () => void;
}

export interface UseIntroOverlayResult {
  readonly phase: IntroPhase;
  readonly videoRef: RefObject<HTMLVideoElement | null>;
  readonly videoHandlers: IntroVideoHandlers;
  /** `false` once the intro is finished, at which point the overlay unmounts. */
  readonly isActive: boolean;
  /** True while the logo screen should be shown. */
  readonly isAwaitingStart: boolean;
  /**
   * Starts the intro. Must be called synchronously from a user-gesture handler
   * so `play()` lands inside the gesture. Ignored after the first call.
   */
  readonly activate: () => void;
  /** Begin the exit immediately. Safe in any phase; ignored once complete. */
  readonly skip: () => void;
}

/**
 * Decides, during render, whether the intro is going to run at all.
 *
 * Resolving this here rather than in an effect avoids both a cascading render
 * and a frame in which a bypassed overlay is briefly visible.
 */
function resolveInitialPhase(
  enabled: boolean,
  config: IntroConfig,
  prefersReducedMotion: boolean,
): IntroPhase {
  // A null film is not a reason to bypass: the logo gate is the entrance to the
  // site, and it stands whether or not there is anything to play behind it.
  const bypass =
    !enabled || (config.behaviour.respectReducedMotion && prefersReducedMotion);

  return bypass ? 'complete' : 'awaiting-interaction';
}

export function useIntroOverlay(
  options: UseIntroOverlayOptions = {},
): UseIntroOverlayResult {
  const {
    config = INTRO_CONFIG,
    enabled = true,
    onIntroStart,
    onIntroExit,
    onIntroComplete,
  } = options;

  const prefersReducedMotion = usePrefersReducedMotion();
  /**
   * The bypass decision is taken once, on mount. A visitor who changes their
   * motion preference mid-intro should not have it restart or abort abruptly.
   */
  const [phase, setPhase] = useState<IntroPhase>(() =>
    resolveInitialPhase(enabled, config, prefersReducedMotion),
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const phaseRef = useRef<IntroPhase>(phase);
  const timerIdsRef = useRef<number[]>([]);
  /** Latches the gate so the intro can only ever be triggered once. */
  const hasInteractedRef = useRef(false);

  /**
   * Latches, so each callback fires at most once per mount. Without these,
   * React's development double-invocation of effects fires them twice.
   */
  const hasNotifiedStartRef = useRef(false);
  const hasNotifiedExitRef = useRef(false);
  const hasNotifiedCompleteRef = useRef(false);

  const callbacksRef = useRef({ onIntroStart, onIntroExit, onIntroComplete });
  useEffect(() => {
    callbacksRef.current = { onIntroStart, onIntroExit, onIntroComplete };
  }, [onIntroStart, onIntroExit, onIntroComplete]);

  const advanceTo = useCallback((next: IntroPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
  }, []);

  const schedule = useCallback((task: () => void, delaySeconds: number) => {
    const id = window.setTimeout(task, secondsToMs(delaySeconds));
    timerIdsRef.current.push(id);
  }, []);

  const notifyComplete = useCallback(() => {
    if (hasNotifiedCompleteRef.current) return;
    hasNotifiedCompleteRef.current = true;
    callbacksRef.current.onIntroComplete?.();
  }, []);

  const notifyExit = useCallback(() => {
    if (hasNotifiedExitRef.current) return;
    hasNotifiedExitRef.current = true;
    callbacksRef.current.onIntroExit?.();
  }, []);

  const notifyStart = useCallback(() => {
    if (hasNotifiedStartRef.current) return;
    hasNotifiedStartRef.current = true;
    callbacksRef.current.onIntroStart?.();
  }, []);

  const complete = useCallback(() => {
    if (phaseRef.current === 'complete') return;
    clearTimers();
    videoRef.current?.pause();
    advanceTo('complete');
    notifyComplete();
  }, [advanceTo, clearTimers, notifyComplete]);

  /**
   * Enters the exit phase and schedules completion.
   *
   * The single exit path: the film ending, a skip, a media error, a refused
   * `play()`, the start timeout and the safety timeout all funnel through here,
   * so the overlay can only ever leave in one way.
   */
  const beginFadeOut = useCallback(() => {
    const current = phaseRef.current;
    if (current === 'fading-out' || current === 'complete') return;

    advanceTo('fading-out');
    // Announced before the fade, not after: the gallery has to be on screen
    // *underneath* the overlay for the dissolve to cross-fade into anything.
    notifyExit();
    schedule(complete, config.timings.fadeOutDurationSeconds);
  }, [advanceTo, complete, config.timings.fadeOutDurationSeconds, notifyExit, schedule]);

  const skip = useCallback(() => {
    beginFadeOut();
  }, [beginFadeOut]);

  /**
   * The decoder has produced frames. This — not a timer — is the cue to lift
   * the gate, so the logo never dissolves onto a still.
   */
  const handlePlaying = useCallback(() => {
    if (phaseRef.current !== 'starting') return;
    advanceTo('playing');
    notifyStart();
  }, [advanceTo, notifyStart]);

  const handleEnded = useCallback(() => {
    if (!config.behaviour.autoCompleteOnEnd) return;
    schedule(beginFadeOut, config.timings.holdAfterVideoSeconds);
  }, [
    beginFadeOut,
    config.behaviour.autoCompleteOnEnd,
    config.timings.holdAfterVideoSeconds,
    schedule,
  ]);

  /** A missing or undecodable asset must not hold the site hostage. */
  const handleError = useCallback(() => {
    beginFadeOut();
  }, [beginFadeOut]);

  /* ---------------------------------------------------------------------- */
  /* The gate                                                               */
  /* ---------------------------------------------------------------------- */

  /**
   * Handles the visitor's first — and only — interaction.
   *
   * Must stay synchronous down to `play()`: browsers grant permission to the
   * call made *during* the gesture, not to one scheduled from it.
   */
  const handleFirstInteraction = useCallback(() => {
    if (hasInteractedRef.current) return;
    if (phaseRef.current !== 'awaiting-interaction') return;
    hasInteractedRef.current = true;

    // The gate stays up until `playing` fires. Entering `starting` is what
    // arms that handler.
    advanceTo('starting');

    const video = videoRef.current;
    if (!video) {
      // No film — the click *is* the hand-over. One dissolve, straight to the
      // gallery, with none of the playback backstops below to arm.
      beginFadeOut();
      return;
    }

    video.currentTime = 0;
    void video.play().catch(() => {
      // Refused or failed. Exit rather than hold the visitor on a logo that
      // will never dissolve.
      beginFadeOut();
    });

    // Two backstops. The first covers a film that buffers forever; the second
    // covers everything else, including a film that starts and then stalls.
    schedule(() => {
      if (phaseRef.current === 'starting') beginFadeOut();
    }, config.timings.startTimeoutSeconds);
    schedule(beginFadeOut, config.timings.safetyTimeoutSeconds);
  }, [
    advanceTo,
    beginFadeOut,
    config.timings.safetyTimeoutSeconds,
    config.timings.startTimeoutSeconds,
    schedule,
  ]);

  /**
   * The hold, and the only thing the sequence actually depends on.
   *
   * Started on mount, cleared on unmount. Nothing else has to happen for the
   * site to open.
   */
  useEffect(() => {
    if (phase !== 'awaiting-interaction') return;

    const id = window.setTimeout(() => {
      handleFirstInteraction();
    }, secondsToMs(config.timings.logoHoldSeconds));

    return () => {
      window.clearTimeout(id);
    };
  }, [config.timings.logoHoldSeconds, handleFirstInteraction, phase]);

  /**
   * Lets an impatient visitor skip the hold. Entirely optional — the timer
   * above opens the site whether or not this ever fires.
   *
   * `pointerdown` covers mouse and touch in one; Enter and Space are handled
   * explicitly so it is reachable without a pointer.
   */
  useEffect(() => {
    if (phase !== 'awaiting-interaction') return;

    const handlePointerDown = () => {
      handleFirstInteraction();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        // Space would otherwise scroll the page beneath the overlay.
        event.preventDefault();
        handleFirstInteraction();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleFirstInteraction, phase]);

  /** Escape must always dismiss a full-screen takeover. */
  useEffect(() => {
    if (!config.behaviour.skipOnEscape) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') skip();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.behaviour.skipOnEscape, skip]);

  /* ---------------------------------------------------------------------- */
  /* Lifecycle                                                              */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    // Bypassed — decided during the first render, so all that is left is to
    // notify. No setState here, and so no extra render.
    if (phaseRef.current === 'complete') {
      notifyExit();
      notifyComplete();
    }
  }, [notifyComplete, notifyExit]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return {
    phase,
    videoRef,
    videoHandlers: {
      onPlaying: handlePlaying,
      onEnded: handleEnded,
      onError: handleError,
    },
    isActive: phase !== 'complete',
    // The gate holds through `starting`: playback has been requested behind it
    // but no frame has rendered yet. Fading earlier would reveal a still.
    isAwaitingStart: phase === 'awaiting-interaction' || phase === 'starting',
    activate: handleFirstInteraction,
    skip,
  };
}
