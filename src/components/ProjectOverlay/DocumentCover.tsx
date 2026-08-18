import type { MediaItem } from '@/data/projectMedia';
import { cn } from '@/utils';

export interface DocumentCoverProps {
  readonly item: MediaItem;
  /** The card shell, passed in so the cover matches the pictures beside it. */
  readonly className?: string;
  /** The row's shape, when the layout gives its cards one. */
  readonly aspect?: number;
}

/**
 * A PDF shown as its own first page, opening in full on click.
 *
 * ---------------------------------------------------------------------------
 * WHY NOT THE BROWSER'S VIEWER
 * ---------------------------------------------------------------------------
 * {@link DocumentView} embeds it, which is right for a section that *is* a
 * presentation and wrong for one document among photographs: a viewer with its
 * own toolbar and scrollbar, taller than everything around it, stops the run of
 * pictures dead.
 *
 * Embedding was also tried as a thumbnail — an `<object>` at card size, made
 * non-interactive so clicks reach the link. It rendered nothing: whether a page
 * is drawn at all is the viewer plugin's decision, and the card came out an
 * empty rectangle. It would also have pulled down the entire file, megabytes of
 * it, to show one page.
 *
 * So the cover is a picture, rendered ahead of time by
 * `scripts/pdf-covers.mjs` and lazily loaded like any other. The PDF itself is
 * fetched only when someone asks for it.
 *
 * `poster` is optional by design: a PDF with no cover yet falls back to the
 * embedded viewer rather than to an empty card.
 */
export function DocumentCover({ item, className, aspect }: DocumentCoverProps) {
  return (
    <a
      href={item.src}
      target="_blank"
      rel="noreferrer"
      aria-label="Открыть презентацию"
      style={aspect === undefined ? undefined : { aspectRatio: String(aspect) }}
      className={cn(className, 'relative block cursor-pointer')}
    >
      <img
        src={item.poster}
        alt=""
        /**
         * `contain` — a presentation cover is a document: cropping it to fill a
         * card cuts the title off. The page keeps its own proportions inside
         * whatever shape the row gives it.
         */
        className={cn(
          'block w-full',
          aspect === undefined ? 'h-auto' : 'h-full object-contain',
        )}
        loading="lazy"
        decoding="async"
        draggable={false}
      />

      {/**
       * The affordance, and the only thing drawn over the artwork.
       *
       * A gradient rather than a panel, so the cover still reads underneath, and
       * it deepens on hover instead of appearing — nothing pops into existence
       * under the cursor.
       */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center',
          'bg-gradient-to-t from-black/70 via-black/25 to-transparent',
          'pt-[clamp(2rem,4vw,3.5rem)] pb-[clamp(0.7rem,1.4vw,1.1rem)]',
          'opacity-90 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'group-hover:opacity-100',
        )}
      >
        <span className="inline-flex items-center rounded-full border border-white/22 bg-black/45 px-[1.2em] py-[0.55em] text-[clamp(0.625rem,0.78vw,0.75rem)] font-medium text-content backdrop-blur-sm">
          Открыть презентацию
        </span>
      </span>
    </a>
  );
}
