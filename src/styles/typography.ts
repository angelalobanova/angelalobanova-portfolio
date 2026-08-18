/**
 * The résumé scene's display type — **one definition, every screen**.
 *
 * Screen 1's two columns and screen 2's «Программы» / «Нейросети» are the same
 * typographic voice, so they are the same string: family, size, leading,
 * weight, tracking and colour in one place. Matching them by eye, or by two
 * clamps that happen to agree today, is exactly how a set drifts a step apart —
 * which is what this replaces.
 *
 * Written out literally, because Tailwind scans source text and cannot see a
 * value that was assembled at runtime.
 */
export const SCENE_DISPLAY =
  'font-sans text-[clamp(1.9rem,5.27vw,4.9rem)] leading-[1.06] font-medium tracking-[-0.035em] text-white';
