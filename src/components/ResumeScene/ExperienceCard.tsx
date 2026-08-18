import { useRef } from 'react';

import type { ExperienceEntry } from '@/data/resumeExperience';
import { useFitOneLine } from '@/hooks/useFitOneLine';
import { CONTROL_ARROW, CONTROL_SMALL } from '@/styles/controls';
import { GLASS_PANEL_SOFT } from '@/styles/surfaces';
import { cn, typeset } from '@/utils';

/**
 * One job, on one square of glass.
 *
 * ---------------------------------------------------------------------------
 * THE SHAPE IS THE HARD CONSTRAINT
 * ---------------------------------------------------------------------------
 * ⚠️ The type here is at its ceiling, and the ceiling was measured rather than
 * guessed: on the live cards at 238px, scaling every level by 1.25 fits with
 * nothing to spare, 1.3 overflows by 13px and 1.45 by 37px. Growing it further
 * needs a wider card or shorter copy — not a smaller line height.
 *
 * A square is the least accommodating box for a paragraph: eight of them have
 * to sit either side of a face without covering it, which caps how large they
 * can be, and the longest of Angela's descriptions runs past 300 characters.
 * Her instruction was explicit — keep every word, keep the square, keep the
 * button on the floor of the card — so the type is set small and tight rather
 * than the text being cut. Nothing here truncates, clamps lines or ellipsises.
 *
 * The five levels are separated by size and colour alone, in her order:
 * company, years, headline, description, link. `flex-col` with the link pushed
 * down by `mt-auto` keeps the button on the floor whatever the paragraph does,
 * so a longer description eats the slack above the button instead of pushing it
 * out of the card.
 */
export function ExperienceCard({
  entry,
  variant = 'square',
  dense = false,
}: {
  readonly entry: ExperienceEntry;
  /**
   * `square` is screen 3's grid of eight. `wide` is screen 4's pair: the same
   * card, given room — it drops the square constraint for a tall minimum and a
   * type step up, because those two will carry more text than these eight do.
   */
  readonly variant?: 'square' | 'wide';
  /**
   * Tighter vertical rhythm, for a card that has to fit a fixed gap.
   *
   * Screen 5's freelance card carries four paragraphs and sits above the logo
   * marquee, so its height is not free — it has a floor to clear. This trims
   * the padding and the interval between paragraphs and drops the tall
   * minimum; the type itself is untouched, because the step is shared with the
   * rest of the résumé and this card has no reason to be the one set smaller.
   *
   * Off everywhere else, so screen 4's pair keeps the rhythm it was tuned to.
   */
  readonly dense?: boolean;
}) {
  const companyRef = useRef<HTMLHeadingElement | null>(null);
  useFitOneLine(companyRef, entry.company);

  return (
    <article
      className={cn(
        GLASS_PANEL_SOFT,
        'flex w-full flex-col overflow-hidden',
        variant === 'square'
          ? 'aspect-square p-[clamp(0.8rem,1.16vw,1.1rem)] text-[clamp(0.7075rem,1vw,0.99rem)]'
          : cn(
              'text-[clamp(0.955rem,1.35vw,1.337rem)]',
              dense
                ? 'p-[clamp(0.95rem,1.25vw,1.2rem)]'
                : 'min-h-[clamp(15rem,34vh,20rem)] p-[clamp(1.2rem,1.7vw,1.65rem)]',
            ),
      )}
    >
      {/* Level 1 — the company, always on one line.
          `useFitOneLine` scales the type down only if the name would wrap, so
          the short names keep the full step and only the long ones give any of
          it up. Nothing is clipped or ellipsised — see the hook for why this is
          measured rather than a size chosen per name. */}
      <h3
        ref={companyRef}
        className="font-sans text-[1.325em] leading-[1.15] font-medium tracking-[-0.015em] whitespace-nowrap text-content-strong"
      >
        {entry.company}
      </h3>

      {/* Level 2 — the years. Figures line up across all eight cards. */}
      <p className="mt-[0.3em] text-[0.8375em] leading-none font-light text-content/45 tabular-nums">
        {entry.years}
      </p>

      {/* Level 3 — what the job was, on exactly two lines.
          The break comes from the data, so all eight reserve the same height
          and sit at the same distance from the company name above them. */}
      <p className="mt-[0.75em] text-[0.919em] leading-[1.3] font-medium text-content/80">
        {entry.headline.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>

      {/* Level 4 — her description, in full.
          `hyphens-auto` matters at this measure: Russian words are long, and in
          a column this narrow one unbreakable word is what forces a ragged
          line. `text-pretty` looks ahead across the paragraph so the last line
          is not left carrying a single word. */}
      <div
        className={cn(
          'text-[0.815em] leading-[1.45] font-light text-pretty hyphens-auto whitespace-pre-line text-content-body/70',
          dense ? 'mt-[0.45em]' : 'mt-[0.6em]',
        )}
      >
        {entry.description.map((paragraph, index) => (
          // The interval between paragraphs is in `em`, so it scales with the
          // card and both wide cards space theirs identically.
          <p
            key={paragraph}
            className={index > 0 ? (dense ? 'mt-[0.7em]' : 'mt-[1.15em]') : undefined}
          >
            {typeset(paragraph)}
          </p>
        ))}
      </div>

      {/* Level 5 — the site.
          `mt-auto` holds it on the floor of the card, so a long description
          takes the slack above it rather than pushing it out.

          A link only when Angela has given an address. Three companies have
          none yet; those render as the same pill, unlinked and dimmed, so the
          card keeps its shape and nothing pretends to lead somewhere. */}
      {entry.siteLabel !== undefined && (
        <div className="mt-auto pt-[0.7em]">
          {entry.url === null || entry.url === undefined ? (
            <span
              className={cn(
                CONTROL_SMALL,
                'w-fit cursor-default border-white/[0.14] opacity-55',
              )}
              style={variant === 'wide' ? { fontSize: '0.72em' } : undefined}
              aria-disabled="true"
            >
              {entry.siteLabel}
            </span>
          ) : (
            <a
              className={cn(CONTROL_SMALL, 'w-fit')}
              style={variant === 'wide' ? { fontSize: '0.72em' } : undefined}
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="truncate">{entry.siteLabel}</span>
              <ArrowIcon />
            </a>
          )}
        </div>
      )}
    </article>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={CONTROL_ARROW}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
