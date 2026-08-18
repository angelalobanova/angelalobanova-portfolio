import { CONTROL_SMALL } from '@/styles/controls';
import { TAG } from '@/styles/surfaces';
import type { ProjectShowcase } from '@/types';
import { cn, typeset } from '@/utils';

export interface ProjectIdentityProps {
  readonly showcase: ProjectShowcase;
  readonly title: string;
}

export interface ProjectBodyProps {
  readonly showcase: ProjectShowcase;
}

/**
 * The identity: number, title, tagline, year.
 *
 * Shown on every tab — it is the project's identity, not the overview's
 * content, so it does not come and go as the right-hand region changes.
 *
 * Hierarchy is carried entirely by size, weight and colour — no rules, no boxes,
 * no labels. The year badge is the one enclosed element, because it is *data*
 * rather than prose: closing it off is what stops it reading as another line of
 * the summary.
 *
 * Split from the written body so the navigation can sit between them — a
 * visitor should be able to reach Чертежи or Фото without reading six
 * paragraphs first.
 */
export function ProjectIdentity({ showcase, title }: ProjectIdentityProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className="text-[clamp(0.625rem,0.72vw,0.75rem)] leading-none font-light text-content/35 tabular-nums">
        {showcase.number}
      </p>

      {/* Title and tagline reserve 1 and 2 lines of their own type, so the
          year badge and the project navigation under them sit at the same
          height on every project. See the note in `ProjectCarousel` — the
          information column follows the same rule, and for the same reason. */}
      <h2 className="mt-[0.85em] h-[1.08em] overflow-hidden font-sans text-[clamp(1.5rem,2.5vw,2.375rem)] leading-[1.08] font-light tracking-[-0.02em] text-ellipsis whitespace-nowrap text-content-strong">
        {title}
      </h2>

      <p // `whitespace-pre-line` so a tagline can author its own break. Taglines
        // without one are unaffected — there is no newline to honour.
        className="mt-[0.55em] line-clamp-2 h-[2.75em] text-[clamp(0.75rem,0.95vw,0.9375rem)] leading-snug font-medium whitespace-pre-line text-content-strong"
      >
        {typeset(showcase.tagline)}
      </p>

      <div className="mt-[1.1em]">
        {/* The badge's own recipe now lives in `styles/surfaces.ts` so the
            résumé's tool pills can be the same object rather than a lookalike.
            Same classes, same order, same rendering — only the colour and the
            figures setting are local. */}
        <span className={cn(TAG, 'text-content/75 tabular-nums')}>{showcase.year}</span>
      </div>

      {/* One outward link, under the year, for a project whose work also lives
          somewhere else — see `ProjectShowcase.link`.

          `CONTROL_SMALL` rather than anything new: it is the site's one
          control at its small size, the same object the résumé cards use, so
          this is that button rather than a lookalike. Nothing is added here but
          the width.

          No arrow. `CONTROL_ARROW` is the round chevron the primary buttons
          carry, and on a pill this size it dominated the label — a text button
          is what this is. */}
      {showcase.link !== undefined && (
        <div className="mt-[0.9em]">
          <a
            className={cn(CONTROL_SMALL, 'w-fit pr-[0.95em]')}
            href={showcase.link.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="truncate">{showcase.link.label}</span>
          </a>
        </div>
      )}
    </div>
  );
}

/**
 * The written introduction, prose and list in the order they were written.
 *
 * `text-wrap: pretty` looks ahead across a whole paragraph and re-flows earlier
 * lines to avoid stranding a single word on the last one. `hyphens: auto`
 * matters more here than it would in English: Russian words are long, and in a
 * column this narrow one unbreakable word is what forces a ragged short line.
 * `max-w-[62ch]` caps the measure so the block never runs to an uncomfortable
 * line length on a wide panel.
 */
/**
 * Typesets a line and turns `**…**` into an accent.
 *
 * ---------------------------------------------------------------------------
 * WHY A MARKER IN THE COPY RATHER THAN A RICHER BLOCK TYPE
 * ---------------------------------------------------------------------------
 * The alternative was making every paragraph an array of runs, which turns a
 * readable sentence in `showcase.ts` into a list of fragments — and the copy is
 * Angela's, edited as prose. Two asterisks leave the sentence a sentence.
 *
 * Nothing changes for a description that has none: the split returns one piece
 * and the text renders exactly as before. That is why this can be added to the
 * shared renderer without touching nineteen other projects.
 *
 * Applied **after** `typeset`, so the non-breaking spaces are already in place
 * and the markers cannot interfere with the binding rules.
 *
 * The accent is a step of weight and a step of brightness — not a colour, not a
 * size. Against `font-light` prose that is enough to catch the eye scanning the
 * column, and little enough that a paragraph with three of them still reads as
 * a paragraph.
 */
function accented(text: string) {
  return typeset(text)
    .split('**')
    .map((part, index) =>
      index % 2 === 1 ? (
        <strong key={index} className="font-medium text-content">
          {part}
        </strong>
      ) : (
        part
      ),
    );
}

export function ProjectBody({ showcase }: ProjectBodyProps) {
  return (
    <div
      className={cn(
        'max-w-[62ch] text-[clamp(0.6875rem,0.82vw,0.8125rem)] leading-[1.75] font-light text-pretty hyphens-auto text-content-body',
        // A long description needs its paragraphs to separate; a short one reads
        // better tight. Opted into per project rather than changed for all.
        showcase.bodySpacing === 'roomy' ? 'space-y-[1.6em]' : 'space-y-[1em]',
      )}
    >
      {showcase.body.map((block, index) =>
        block.kind === 'paragraph' ? (
          <p key={index}>{accented(block.text)}</p>
        ) : block.kind === 'lead-in' ? (
          /**
           * Belongs to the list below it, so it keeps the full gap above — put
           * there by `space-y` — and overrides the one below with a much
           * smaller one, binding it to the items it introduces. Brighter than
           * the prose by a step, which is the whole distinction: no rule, no
           * weight change, nothing that reads as a heading in a description.
           */
          <p key={index} className="mb-[0.6em] text-content/85">
            {accented(block.text)}
          </p>
        ) : (
          <ul key={index} className="space-y-[0.4em]">
            {block.items.map((item) => (
              // The marker is drawn rather than listed: `list-disc` puts the
              // bullet on the text's own baseline box, which sits it too low
              // against this line height. A flex row lets it be placed
              // optically instead.
              <li key={item} className="flex gap-[0.7em]">
                <span
                  aria-hidden="true"
                  className="mt-[0.62em] size-[0.22em] shrink-0 rounded-full bg-content-body/45"
                />
                <span>{accented(item)}</span>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
