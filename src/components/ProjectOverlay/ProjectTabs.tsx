import type { ShowcaseTab } from '@/types';
import { cn } from '@/utils';

export interface ProjectTabsProps {
  readonly tabs: readonly ShowcaseTab[];
  readonly activeId: string;
  readonly onSelect: (id: string) => void;
  /** Ties each pill to the panel it controls, for assistive technology. */
  readonly panelIdFor: (tabId: string) => string;
  readonly tabIdFor: (tabId: string) => string;
}

/**
 * The project navigation, in the left information column.
 *
 * It sits where the category tags used to, under the description — the primary
 * way through the project, in the one block that is on screen whatever tab is
 * open. It wraps rather than scrolls, because the column is narrow and a
 * three-or-four item rail reads fine on two lines.
 *
 * A real `tablist`, not a row of buttons: arrow keys move between pills and
 * `aria-selected` carries the state, so the overlay is navigable without a
 * pointer. The selected pill is marked by a small dot and a slightly brighter
 * fill rather than by a colour — the panel has no accent, and introducing one
 * here would be the loudest thing on screen.
 */
export function ProjectTabs({
  tabs,
  activeId,
  onSelect,
  panelIdFor,
  tabIdFor,
}: ProjectTabsProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (direction === 0) return;

    event.preventDefault();
    const current = tabs.findIndex((tab) => tab.id === activeId);
    const next = tabs[(current + direction + tabs.length) % tabs.length];
    if (next) onSelect(next.id);
  };

  return (
    <div
      role="tablist"
      aria-label="Разделы проекта"
      onKeyDown={handleKeyDown}
      className="flex flex-wrap items-center gap-[0.5rem]"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;

        return (
          <button
            key={tab.id}
            id={tabIdFor(tab.id)}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={panelIdFor(tab.id)}
            tabIndex={isActive ? 0 : -1}
            onClick={() => {
              onSelect(tab.id);
            }}
            className={cn(
              'flex cursor-pointer items-center gap-[0.55em] rounded-full border py-[0.6em] pr-[0.95em] pl-[0.95em]',
              'text-[clamp(0.625rem,0.74vw,0.78125rem)] leading-none font-medium whitespace-nowrap',
              // On a phone these are the only way between sections, and at the
              // clamp's 10px floor the pill is 22px tall — under half a finger.
              // `max-md:` so the rule exists only inside the phone's media
              // query and the desktop rail is untouched.
              'max-md:min-h-11 max-md:pr-[0.95rem] max-md:pl-[0.95rem] max-md:text-[0.75rem]',
              'transition-[background-color,border-color,color] duration-400 ease-out',
              isActive
                ? 'border-white/[0.18] bg-white/[0.085] text-content'
                : 'border-white/[0.08] bg-white/[0.03] text-content/55 hover:border-white/[0.16] hover:bg-white/[0.06] hover:text-content',
            )}
          >
            {/* Dot on the selected pill, chevron on the rest — so the rail
                reads as "you are here, and there is more that way". */}
            {isActive ? (
              <span
                aria-hidden="true"
                className="size-[0.3rem] rounded-full bg-content"
              />
            ) : (
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            )}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
