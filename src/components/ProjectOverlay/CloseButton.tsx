export interface CloseButtonProps {
  /**
   * The very same callback the «Закрыть проект» control uses — not a second
   * close path. There is one way to close the showcase and both controls take
   * it, so the reverse animation cannot diverge between them.
   */
  readonly onClose: () => void;
  /**
   * Overridden by the project view, whose ✕ leaves the project altogether
   * rather than folding the panel away. Same control, different destination —
   * and a screen reader should be told which.
   */
  readonly label?: string;
}

/**
 * The secondary dismissal, top-left of the panel.
 *
 * Sized and weighted to be findable without being the first thing seen: the
 * primary control is still «Закрыть проект» down on the artwork, and this is
 * the affordance for someone who has scrolled deep into the panel and wants out
 * without hunting for it.
 *
 * `scale` is a standalone CSS property in Tailwind v4, so the hover scale is
 * named explicitly in the transition — `transition-transform` would not cover
 * it.
 */
export function CloseButton({ onClose, label = 'Закрыть проект' }: CloseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-white/[0.14] bg-white/[0.055] text-content/70 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.9)] backdrop-blur-[10px] transition-[background-color,border-color,color,scale] duration-200 ease-out hover:scale-105 hover:border-white/30 hover:bg-white/[0.12] hover:text-content"
    >
      <svg
        width="14"
        height="14"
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
  );
}
