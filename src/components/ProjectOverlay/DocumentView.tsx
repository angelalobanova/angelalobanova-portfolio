import type { MediaItem } from '@/data/projectMedia';

export interface DocumentViewProps {
  readonly item: MediaItem;
}

/**
 * A PDF shown in the browser's own viewer.
 *
 * ---------------------------------------------------------------------------
 * WHY AN `<object>` AND NOT A RENDERING LIBRARY
 * ---------------------------------------------------------------------------
 * The brief is that the presentation stays a PDF — scrollable and zoomable in
 * place, not sliced into images. Every browser already ships a viewer that does
 * exactly that, with text selection, search and print for free. Handing it the
 * file directly is a few lines; adding PDF.js would be ~350 KB of JavaScript to
 * reimplement what is already there, and would still have to be styled to match.
 *
 * `<object>` over `<iframe>` for the fallback: if a browser cannot display it,
 * the children render instead of a blank rectangle.
 *
 * The frame is tall rather than sized to content — a PDF's page count is not
 * knowable from here, and the element cannot grow to fit it.
 */
export function DocumentView({ item }: DocumentViewProps) {
  return (
    <div className="overflow-hidden rounded-[1.125rem] border border-white/[0.07] bg-white/[0.025] shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9)]">
      <object
        data={item.src}
        type="application/pdf"
        className="block h-[clamp(24rem,72vh,54rem)] w-full"
        aria-label="Презентация"
      >
        <div className="grid place-items-center gap-3 p-8 text-center">
          <p className="text-[clamp(0.6875rem,0.82vw,0.8125rem)] font-light text-content-body">
            Ваш браузер не может показать PDF здесь.
          </p>
          <a
            href={item.src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-full border border-white/22 bg-white/[0.04] px-[1.2em] py-[0.6em] text-[clamp(0.6875rem,0.8vw,0.8125rem)] font-medium text-content transition-[background-color,border-color] duration-300 ease-out hover:border-white/40 hover:bg-white/[0.09]"
          >
            Открыть презентацию
          </a>
        </div>
      </object>
    </div>
  );
}
