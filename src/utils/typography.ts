/**
 * Russian typesetting helpers.
 *
 * Applied at render time rather than baked into the copy. That is the whole
 * point: a rule stored in the strings only covers the strings that existed when
 * someone remembered to apply it, and the brief is that this holds for every
 * future description too. Here it is impossible to forget.
 */

/**
 * Words that must never end a line.
 *
 * Russian typographic convention: one- and two-letter prepositions and
 * conjunctions bind to what follows, because a line ending in «в» or «и» reads
 * as a stumble. Longer prepositions (`перед`, `через`, `между`) are included
 * because the brief names them.
 */
const BINDING_WORDS = [
  'в',
  'во',
  'на',
  'к',
  'ко',
  'с',
  'со',
  'по',
  'от',
  'до',
  'из',
  'без',
  'при',
  'под',
  'над',
  'перед',
  'через',
  'между',
  'для',
  'о',
  'об',
  'обо',
  'и',
  'а',
  'но',
  'или',
  'либо',
  'что',
  'как',
  'же',
  'ли',
  'не',
  'ни',
  'у',
  // Not a preposition, but a single letter, and a line ending in one reads as
  // a stumble exactly like «в» or «и» does. Angela's descriptions are written
  // in the first person, so «я» starts a great many clauses.
  'я',
  /**
   * Short possessives, for the same reason.
   *
   * Strict Russian practice binds prepositions and conjunctions; these are
   * pronouns and sit outside it. They are here because they behave like
   * function words in this copy — «их до готового результата», «её дальнейшего
   * развития» — and both turned up stranded at the end of a line in real
   * measurements. Kept to this short closed set: binding every pronoun would
   * loosen the lines for no gain.
   */
  'его',
  'её',
  'их',
  'за',
  'то',
  'так',
  'это',
];

/**
 * The word must start a word — checked by **lookbehind**, which is the point.
 *
 * Consuming the preceding space instead left two short words in a row half
 * done: in «и с удовольствием» the match for «и » swallowed the space in front
 * of «с», so «с» had nothing to match against and stayed loose at the end of a
 * line. A lookbehind examines that character without consuming it, so every
 * word in a run binds.
 */
const BINDING = new RegExp(
  String.raw`(?<=^|[\s(«"„—-])(${BINDING_WORDS.join('|')})\s+`,
  'giu',
);

const NBSP = ' ';

/**
 * Binds short words to the word after them, and keeps a few other pairs whole.
 *
 * Idempotent: it matches ordinary spaces only, so text that already carries
 * non-breaking spaces passes through untouched and re-running it changes
 * nothing.
 *
 * This handles the *hanging word* half of the brief. The other half — widows,
 * orphans and balanced line lengths — is `text-wrap: pretty` on the block
 * itself, which looks ahead across the paragraph and re-flows earlier lines so
 * the last one is never a single word. CSS can do that; a string cannot.
 */
export function typeset(text: string): string {
  return (
    text
      .replace(BINDING, `$1${NBSP}`)
      // A number never parts from its unit: «16 игрушек», «90 × 90 мм».
      .replace(/(\d)\s+(?=[^\s])/gu, `$1${NBSP}`)
      // An em dash never starts a line.
      .replace(/\s+—\s+/gu, `${NBSP}— `)
  );
}
