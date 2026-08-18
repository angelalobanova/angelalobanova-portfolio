import type { SceneActor } from '@/data/resumeScene';

/** Progress within `[from, to]`, clamped to 0 → 1. */
export function band(progress: number, from: number, to: number): number {
  if (to <= from) return progress >= to ? 1 : 0;
  return Math.min(1, Math.max(0, (progress - from) / (to - from)));
}

/**
 * Smoothstep. Takes the hard edges off a linear band so an actor eases in and
 * out of its own range rather than starting and stopping abruptly — which is
 * what keeps five states reading as one continuous move.
 */
export function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

export interface ActorState {
  readonly opacity: number;
  readonly transform: string;
}

/**
 * Where an actor is at a given progress.
 *
 * One function for every element on the stage, so nothing can drift: an actor
 * travels in from `from*` across its `enter` band, sits still, then leaves
 * across `exit` — by default reversing its entrance, which is why the
 * composition feels like it recomposes rather than cutting.
 *
 * Only `opacity` and `transform` are produced. Nothing here can trigger layout.
 */
export function actorState(actor: SceneActor, progress: number): ActorState {
  const appear = ease(band(progress, actor.enter[0], actor.enter[1]));
  const leave = actor.exit ? ease(band(progress, actor.exit[0], actor.exit[1])) : 0;

  const fromX = actor.fromX ?? 0;
  const fromY = actor.fromY ?? 0;
  const fromScale = actor.fromScale ?? 0.92;
  const toX = actor.toX ?? -fromX * 0.5;
  const toY = actor.toY ?? -fromY * 0.5;
  const toScale = actor.toScale ?? 1.04;

  // In: from → settled. Out: settled → to. The two are blended by `leave`, so
  // an actor that is still arriving when it starts to leave does not jump.
  const x = fromX * (1 - appear) + toX * leave;
  const y = fromY * (1 - appear) + toY * leave;
  const scale = fromScale + (1 - fromScale) * appear + (toScale - 1) * leave;

  return {
    opacity: appear * (1 - leave),
    transform: `translate3d(${String(Math.round(x * 100) / 100)}px, ${String(
      Math.round(y * 100) / 100,
    )}px, 0) scale(${String(Math.round(scale * 1000) / 1000)})`,
  };
}
