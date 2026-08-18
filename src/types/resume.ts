/**
 * Résumé model.
 *
 * The page is an interactive one-screen CV: a headline, four chapters of work
 * history that replace one another inside a fixed frame, and a strip of client
 * marks along the bottom. This describes what the page renders; the content
 * itself lives in `data/resume.ts` and is placeholder for now.
 */

/** The opening statement, one line per row. */
export interface ResumeHeadline {
  readonly lines: readonly string[];
}

/** A titled list under the headline — expertise, AI tools. */
export interface ResumeSkillGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly string[];
}

/** One position. `side` is which edge of the frame the card enters from. */
export interface ResumeRole {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly years: string;
  readonly summary: string;
  readonly side: 'left' | 'right';
  /** Real photograph, once there is one. A placeholder frame is drawn until. */
  readonly image?: { readonly src: string; readonly alt: string };
}

/** One screen of the CV: a handful of positions shown together. */
export interface ResumeChapter {
  readonly id: string;
  readonly label: string;
  readonly roles: readonly ResumeRole[];
}
