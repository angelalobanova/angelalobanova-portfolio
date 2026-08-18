/**
 * The two enclosed surfaces the site uses, lifted out of the project overlay so
 * anything else can *be* them rather than resemble them.
 *
 * Both were already in the codebase — the overlay's panel and the year badge on
 * a project header. They are here unchanged, so the overlay looks exactly as it
 * did; what is new is that a second place can now use them without a second set
 * of values to drift.
 *
 * Class strings rather than components, and every class written out literally:
 * Tailwind scans source text, so nothing here may be assembled or interpolated.
 */

/**
 * The glass panel — the open project card's own surface.
 *
 * Translucent rather than filled, one hairline, a wide soft shadow and a heavy
 * blur with a touch of saturation, so whatever is behind it reads as *behind*
 * it. Colour and radius only; a caller adds its own size and position.
 */
export const GLASS_PANEL =
  'rounded-[1.75rem] border border-white/[0.11] bg-[rgb(10_10_12/0.62)] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.95)] backdrop-blur-[28px] backdrop-saturate-[1.4]';

/**
 * The same panel, more transparent — for glass that sits **over the picture**.
 *
 * The project overlay's panel covers a page; this one covers Angela's own hair
 * and shoulder, and at 62% opacity it would simply hide them. At 44%, with the
 * blur eased back so the image behind stays legible as an image rather than
 * becoming a smear, she reads as standing *behind* the interface.
 *
 * A separate constant rather than an override at the call site: two panels with
 * genuinely different jobs, each stated once. Changing one must not change the
 * other, which is exactly what a shared string with a local patch would do.
 */
export const GLASS_PANEL_SOFT =
  'rounded-[1.75rem] border border-white/[0.13] bg-[rgb(10_10_12/0.44)] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] backdrop-blur-[16px] backdrop-saturate-[1.25]';

/**
 * The tag — a small enclosed pill for a single piece of data.
 *
 * The year badge on a project is this, and so is every tool name in the résumé.
 * Deliberately quieter than {@link CONTROL}: no scale, no glow, no arrow. It is
 * a label, not a control, and nothing about it suggests it can be pressed.
 *
 * Carries no text colour — the caller sets it, so a badge can sit back at 75%
 * while a tool name reads at full strength without the two fighting over which
 * `color` utility wins.
 */
export const TAG =
  'inline-flex items-center rounded-full border border-white/[0.10] bg-white/[0.045] px-[0.9em] py-[0.42em] text-[clamp(0.625rem,0.72vw,0.75rem)] leading-none font-medium';
