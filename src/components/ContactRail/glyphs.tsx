/**
 * The two brand marks, drawn inline.
 *
 * Lucide 1.x removed brand icons for trademark reasons, so Instagram and
 * Telegram are hand-drawn to Lucide's own conventions — 24-unit viewBox,
 * `currentColor` stroke, no fill — so all four contact marks share one visual
 * language. Shared by the header rail and the résumé's contact block.
 */
export interface IconProps {
  readonly size?: number;
  readonly strokeWidth?: number;
}

/**
 * Brand marks, drawn inline.
 *
 * Lucide 1.x removed brand icons for trademark reasons, so Instagram and
 * Telegram are hand-drawn to Lucide's own conventions — 24-unit viewBox,
 * `currentColor` stroke, no fill — so all four share one visual language.
 */
export function InstagramIcon({ size = 20, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TelegramIcon({ size = 20, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.5 3.5 2.8 10.6a.5.5 0 0 0 .04.94l4.6 1.42 1.74 5.3a.5.5 0 0 0 .87.16l2.5-2.9 4.6 3.38a.5.5 0 0 0 .78-.3l3.3-14.4a.5.5 0 0 0-.68-.58Z" />
      <path d="m7.44 12.96 12-8.2-7.9 9.1" />
    </svg>
  );
}
