/**
 * The site's one control.
 *
 * «Открыть проект» is the reference, and this is that control's styling lifted
 * out of it so the navigation can *be* the same object rather than resemble it.
 * Both import from here; there is no second set of values to drift.
 *
 * Everything the button does is here — the frosted fill, the hairline border,
 * the pill, the type, the shadow-and-glow pair, the hover, the press, and the
 * arrow's step to the right. A change made here changes every control on the
 * site at once, which is the point.
 *
 * Class *strings* rather than a component, deliberately: the CTA is a
 * `<button>` and the navigation is a `<NavLink>`, and wrapping both in one
 * component would mean a polymorphic `as` prop earning nothing. Tailwind scans
 * source text, so every class must be written out literally in this file —
 * never assembled from fragments or interpolated values.
 *
 * ⚠️ The type size, the padding and the gap live **here**, not on the
 * instances. They were on the instances once and the navigation drifted a step
 * smaller than the CTA. Nothing about a control's appearance belongs on the
 * element that uses it: only geometry that is genuinely local — a width, an
 * alignment — is added at the call site.
 */

/**
 * Everything about the control except how big it is: the frosted fill, the
 * hairline, the pill, the weight, the shadow-and-glow pair, the hover, the
 * focus ring and the press.
 *
 * `group` is part of the contract: {@link CONTROL_ARROW} keys off it.
 *
 * `scale` is a standalone property in Tailwind v4, which is why the transition
 * names it explicitly — `transition-transform` would not cover it, and it also
 * lets the hover scale compose with a GSAP `transform` instead of fighting it.
 *
 * Split out so a second size can exist without a second *appearance*. Every
 * class is still written out literally in this file, which is what Tailwind's
 * scanner needs; the composition below only joins strings it can already see.
 */
const CONTROL_SHAPE =
  'group flex cursor-pointer items-center gap-5 rounded-full border border-white/25 bg-white/[0.10] font-medium text-white shadow-[0_6px_20px_-8px_rgb(0_0_0/0.55),0_0_70px_10px_rgb(0_0_0/0.22)] backdrop-blur-[18px] transition-[background-color,border-color,box-shadow,scale,backdrop-filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.015] hover:border-white/40 hover:bg-white/[0.16] hover:shadow-[0_8px_24px_-8px_rgb(0_0_0/0.6),0_0_70px_10px_rgb(0_0_0/0.24)] hover:backdrop-blur-[22px] focus-visible:scale-[1.015] focus-visible:border-white/40 focus-visible:outline-none active:scale-[0.99]';

/** The control itself, at its default size. «Открыть проект» is this. */
export const CONTROL = `${CONTROL_SHAPE} py-[0.7em] pr-[1em] pl-[1.35em] text-[clamp(0.8125rem,0.95vw,0.9375rem)]`;

/**
 * The same control, larger and **label-only**.
 *
 * A size, not a restyle: every visual property comes from the same shape string
 * as {@link CONTROL}, so these cannot drift from «Открыть проект».
 *
 * Two differences beyond scale, both consequences of having no arrow:
 *
 * - the padding is symmetric. `CONTROL`'s is not — it carries more on the left
 *   than the right, which is what centres a label *against an arrow*. Keep that
 *   on a label-only pill and the text sits visibly off-centre.
 * - `justify-center`, so the label is centred in the pill rather than packed to
 *   the start of it.
 *
 * The padding is in `em`, so it scales with the type step on its own.
 */
export const CONTROL_LARGE = `${CONTROL_SHAPE} justify-center px-[1.5em] py-[0.8em] text-center text-[clamp(0.6875rem,0.98vw,0.9375rem)] whitespace-nowrap`;

/**
 * The same control, small enough to sit on the floor of a square card.
 *
 * The résumé's experience cards are squares that must hold a full paragraph, so
 * their link has to be compact. Shape, border, radius, fill, blur, hover and
 * press all still come from the one shape string; only the type step, the gap
 * and the padding are tighter. `max-w-full` with a truncating label keeps a long
 * company name inside the card rather than widening the pill past its wall.
 */
export const CONTROL_SMALL = `${CONTROL_SHAPE} max-w-full gap-[0.6em] py-[0.55em] pr-[0.75em] pl-[0.95em] text-[clamp(0.6rem,0.806vw,0.75rem)]`;

/**
 * The arrow inside a control. Steps right on hover — the whole of the motion,
 * deliberately.
 *
 * Its own element so the translate cannot collide with any transform the
 * control itself carries.
 */
export const CONTROL_ARROW =
  'shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[5px]';

/** The same arrow on a control that goes back. Steps left instead. */
export const CONTROL_ARROW_BACK =
  'shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-[5px]';
