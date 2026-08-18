/**
 * The page's horizontal inset.
 *
 * The Projects grid and the navigation rail both use this, so «Контакты» and
 * the fifth column share one right edge at every viewport. They drifted apart
 * once — the grid moved to a wide viewport-relative inset while the rail was
 * still on `layout-container`, which caps at 90rem — and the fix is not to
 * match the two numbers by hand but to have only one number.
 *
 * A class string rather than a token, because Tailwind scans source *text*: an
 * arbitrary value has to appear literally somewhere for the CSS to exist.
 *
 * `layout-container` is still right for reading surfaces — About, the résumé —
 * where a measure cap is the point. It is wrong for a contact sheet, which
 * should use the screen it is given.
 */
export const PAGE_INSET = 'px-[6.5vw]';
