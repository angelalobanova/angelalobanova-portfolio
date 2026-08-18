/**
 * Pages are imported directly (`@/pages/ProjectPage`) rather than through this
 * barrel, so that `React.lazy` can code-split each one. Re-exporting them here
 * would pull every page into the same chunk.
 */

export {};
