import type { ResumeRole } from '@/types';
import { cn } from '@/utils';

export interface ExperienceCardProps {
  readonly role: ResumeRole;
}

/**
 * One position, as a glass card.
 *
 * Same treatment as the project showcase: a near-transparent white fill over a
 * blur, a hairline border and a soft shadow, so the CV reads as part of the
 * same object as the rest of the site rather than a page bolted on.
 *
 * `side` decides which edge it sits against. It is a layout property today and
 * the entrance direction later — the alternation is already in the data, so the
 * animation task will not have to invent it.
 */
export function ExperienceCard({ role }: ExperienceCardProps) {
  return (
    <article
      className={cn(
        'flex w-full max-w-[30rem] items-start gap-5 rounded-2xl border border-white/[0.12] bg-white/[0.05] p-5 shadow-[0_18px_44px_-28px_rgb(0_0_0/0.9)] backdrop-blur-[18px]',
        role.side === 'right' ? 'ml-auto' : 'mr-auto',
      )}
    >
      {/* Placeholder frame. A real photograph replaces it without changing the
          card — same box, same rounding. */}
      {role.image ? (
        <img
          src={role.image.src}
          alt={role.image.alt}
          className="size-16 shrink-0 rounded-xl object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div
          aria-hidden="true"
          className="size-16 shrink-0 rounded-xl border border-white/[0.10] bg-white/[0.06]"
        />
      )}

      <div className="min-w-0">
        <h3 className="truncate font-sans text-[0.9375rem] leading-tight font-medium text-content-strong">
          {role.company}
        </h3>
        <p className="mt-1 truncate text-[0.8125rem] leading-tight font-light text-content/70">
          {role.role}
        </p>
        <p className="mt-1 text-[0.6875rem] leading-tight font-light text-content/45 tabular-nums">
          {role.years}
        </p>
        <p className="mt-3 text-[0.75rem] leading-[1.6] font-light text-content-body/80">
          {role.summary}
        </p>
      </div>
    </article>
  );
}
