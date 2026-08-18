/**
 * The résumé scene's score — **placeholder content, real choreography**.
 *
 * Every actor on the stage is described here: when it is on, where it comes
 * from and where it settles. The component reads this and does nothing else, so
 * re-timing the scene is an edit to a table rather than to animation code.
 *
 * The words and the cards are deliberately placeholders. Angela is supplying
 * the copy, the tools and the real work separately; nothing here invents a
 * fact, and each placeholder says what it is.
 */

/** The five states, as bands of the 0 → 1 progress. */
export const SCENE_BANDS = {
  greeting: [0, 0.2],
  tools: [0.2, 0.4],
  experienceOne: [0.4, 0.6],
  experienceTwo: [0.6, 0.8],
  finale: [0.8, 1],
} as const;

/**
 * One animated element.
 *
 * `enter` and `exit` are progress ranges: the actor fades and travels in across
 * `enter` and back out across `exit`. Giving each actor its own ranges — rather
 * than switching whole screens — is what makes the five states one continuous
 * scene: the greeting is still leaving while the tools are already arriving.
 */
export interface SceneActor {
  readonly id: string;
  /** `[from, to]` progress over which it arrives. */
  readonly enter: readonly [number, number];
  /** `[from, to]` progress over which it leaves. Omit to stay to the end. */
  readonly exit?: readonly [number, number];
  /** Where it travels from, in pixels, relative to its settled place. */
  readonly fromX?: number;
  readonly fromY?: number;
  /** Scale it grows from. Defaults to 0.92. */
  readonly fromScale?: number;
  /** Where it goes as it leaves. Defaults to the reverse of the entrance. */
  readonly toX?: number;
  readonly toY?: number;
  readonly toScale?: number;
}

/**
 * Screen 1 leaves *before* screen 2 is anywhere near arriving.
 *
 * It used to overlap: the words «Программы» and «Нейросети» began unmasking at
 * 0.2 while the headline was still on screen until 0.33, so the two screens
 * were briefly on top of each other. Now screen 1 starts leaving the moment it
 * has finished assembling (0.229) and is completely gone by 0.30, and nothing
 * from screen 2 begins until {@link SCREEN_GAP} has passed.
 */
const GREETING_EXIT: readonly [number, number] = [0.235, 0.3];

/**
 * Screen 1's five buttons — the disciplines, in Angela's order.
 *
 * Inert for now: styled exactly like «Открыть проект», with nothing behind them
 * until she says where each should lead.
 */
export const GREETING_BUTTONS: readonly {
  readonly id: string;
  readonly label: string;
}[] = ['Брендинг', 'Упаковка', 'AI-контент', 'Видео и анимация', '3D и визуализация'].map(
  (label, index) => ({ id: `greeting-button-${String(index)}`, label }),
);

/**
 * The headline, one line per element.
 *
 * The breaks are Angela's and are held as separate strings so they are
 * typography rather than luck — nothing about a width, a font or a translation
 * can reflow them.
 */
export const GREETING_LINES: readonly string[] = [
  // Lower case throughout, as on screens 2 and 3. The name is the only
  // exception — 'AI' was capitalised as an abbreviation until Angela asked for
  // that letter lower too, so the rule here is now simply: everything but the
  // name is lower case.
  'привет, я',
  'Анжела.',
  'арт-директор.',
  'ai creator.',
  'дизайнер.',
];

/**
 * The right-hand block, one line per element — the counterweight to
 * {@link GREETING_LINES}.
 *
 * Same rule: the breaks are Angela's, taken from her reference, and are held as
 * separate strings so nothing can reflow them.
 */
export const GREETING_LINES_RIGHT: readonly string[] = [
  'создаю',
  'контент',
  'для брендов,',
  'продуктов',
  'и медиа.',
];

/**
 * ---------------------------------------------------------------------------
 * SCREEN 1 IS ASSEMBLED BY SCROLLING, IN THREE STAGES
 * ---------------------------------------------------------------------------
 * Nothing is on screen at rest. The visitor builds the composition:
 *
 *   1. {@link BUTTONS_ENTER} — the five disciplines rise,
 *   2. {@link HEADLINE_START} — the headline arrives, line by line, from the
 *      left,
 *   3. {@link RIGHT_START} — the right-hand block answers it, mirrored.
 *
 * Consecutive, not concurrent: each stage is settled before the next one moves,
 * which is what makes the order legible instead of it all arriving at once.
 * Everything is in place by 0.23 and the screen then holds until
 * {@link GREETING_EXIT}.
 */
const BUTTONS_ENTER: readonly [number, number] = [0.008, 0.045];

/**
 * ---------------------------------------------------------------------------
 * THE TWO COLUMNS ARE UNMASKED, NOT MOVED IN
 * ---------------------------------------------------------------------------
 * Each line is already in its final place; what changes is how much of it is
 * uncovered. A `clip-path` travels across the line — left to right on the left
 * column, right to left on the right — so the type reads as part of the picture
 * being revealed rather than as a block that flew in from off-screen.
 *
 * The bands below are the whole choreography, and they are *progress*, not
 * seconds: stop scrolling half way through a band and the line stops half
 * uncovered. There is no timer anywhere in it.
 *
 * The right column starts at {@link RIGHT_START}, by which point the left is
 * about two-thirds open — late enough to read as an answer, early enough that
 * the two still belong to one movement.
 */
const HEADLINE_START = 0.055;
const LINE_STEP = 0.01;
const LINE_TRAVEL = 0.05;

const RIGHT_START = 0.11;
const RIGHT_STEP = 0.008;
const RIGHT_TRAVEL = 0.05;

const revealBands = (
  count: number,
  start: number,
  step: number,
  travel: number,
): readonly (readonly [number, number])[] =>
  Array.from(
    { length: count },
    (_unused, index) => [start + index * step, start + index * step + travel] as const,
  );

/** When each line of the left column is uncovered, top line first. */
export const LEFT_REVEAL = revealBands(
  GREETING_LINES.length,
  HEADLINE_START,
  LINE_STEP,
  LINE_TRAVEL,
);

/** The same for the right column, mirrored and later. */
export const RIGHT_REVEAL = revealBands(
  GREETING_LINES_RIGHT.length,
  RIGHT_START,
  RIGHT_STEP,
  RIGHT_TRAVEL,
);

/**
 * How far a line sits from its resting place while still covered.
 *
 * Deliberately tiny — a lift, not a parallax. The line is never anywhere the
 * eye would call "somewhere else"; it settles as it opens.
 */
export const REVEAL_RISE_PX = 12;
export const REVEAL_SHIFT_PX = 16;

/**
 * Screen 1's actors: the button row, then the two columns.
 *
 * The row is **one actor, not five** — the five rise together as a single
 * object, which is the composition Angela approved. Its entrance is driven by
 * scroll progress like everything else on this stage; there is no timer and no
 * visibility trigger, so the row cannot appear without the visitor having
 * scrolled for it.
 *
 * The lines carry only their **exit** here. Their entrance is a mask, which is
 * neither an opacity nor a transform, so it is driven separately from
 * {@link LEFT_REVEAL} and {@link RIGHT_REVEAL} — folding it into the generic
 * actor would make that type mean two different things. `enter: [0, 0]` marks
 * them as "already arrived" for the scroll's purposes; what the visitor sees is
 * the mask underneath.
 */
const lineExitActors = (
  lines: readonly string[],
  prefix: string,
  direction: -1 | 1,
): readonly SceneActor[] =>
  lines.map((_line, index) => ({
    id: `${prefix}-${String(index)}`,
    enter: [0, 0] as const,
    exit: GREETING_EXIT,
    fromScale: 1,
    toX: 120 * direction,
    toScale: 1,
  }));

export const GREETING_ACTORS: readonly SceneActor[] = [
  {
    id: 'greeting-buttons',
    enter: BUTTONS_ENTER,
    exit: GREETING_EXIT,
    fromY: 46,
    fromScale: 1,
    toY: -40,
    toScale: 1,
  },
  ...lineExitActors(GREETING_LINES, 'greeting-line', -1),
  ...lineExitActors(GREETING_LINES_RIGHT, 'greeting-right', 1),
];

/**
 * Screen 2's left panel — the software, exactly as Angela listed it.
 *
 * One flow rather than columns: eight names wrap naturally in the panel's
 * width, and forcing them into a grid would leave ragged gaps.
 */
export const SOFTWARE_TOOLS: readonly string[] = [
  'Adobe Photoshop',
  'Adobe Illustrator',
  'Adobe InDesign',
  'Figma',
  'Adobe After Effects',
  'CapCut',
  'PowerPoint',
  'Blender 3D',
];

/**
 * Screen 2's right panel — the neural tools, exactly as Angela listed them.
 *
 * Two columns of eight, a strict grid. It previously carried a third level —
 * groups, separated by a wider interval — which the even 8 × 2 replaces; there
 * is no group spacing left to preserve.
 *
 * **Flux was removed on request** and must not come back. Order is hers and is
 * not sorted anywhere.
 */
export const AI_TOOLS: readonly (readonly string[])[] = [
  [
    'Midjourney',
    'Nano Banana',
    'Seedream',
    'Grok',
    'Suno',
    'ElevenLabs',
    'ChatGPT',
    // The eighth slot Angela left open: Claude Code is the one name from her
    // list that the right-hand column of eight does not already hold.
    'Claude Code',
  ],
  [
    'Seedance 2.5',
    'Veo 3',
    'Kling AI',
    'Higgsfield',
    'Sora',
    'HeyGen',
    'Runway',
    'Hailuo ai',
  ],
];

/**
 * ---------------------------------------------------------------------------
 * SCREEN 2 — STRAIGHT OFF THE BACK OF SCREEN 1
 * ---------------------------------------------------------------------------
 * The two headings are not panel titles; they are typography at screen 1's own
 * size, and they arrive the way screen 1's lines do — **unmasked**, «Программы»
 * opening left to right and «Нейросети» right to left. That is what ties the
 * two screens together: same mechanic, same easing, mirrored.
 *
 * `TOOLS_START` is exactly where screen 1 finishes leaving — no interval. The
 * words and the lists under them all begin on that same frame, so the handover
 * is continuous: the last of screen 1 goes and screen 2 is already coming.
 *
 * (There was a one-second gap here, and briefly a second beat that held the
 * lists back until the words had landed. Both were removed on request in favour
 * of this continuous version.)
 */
const TOOLS_START = GREETING_EXIT[1];
const TOOLS_WORDS_TRAVEL = 0.055;
const TOOLS_LIST_START = TOOLS_START;
const TOOLS_EXIT: readonly [number, number] = [0.37, 0.43];

/**
 * When each word is uncovered.
 *
 * **The same band, deliberately.** They open together, mirrored — one left to
 * right, the other right to left — so the pair reads as one movement rather
 * than as two things taking turns. Sharing the constant is what guarantees it:
 * there are no two numbers that could drift apart.
 */
const TOOLS_WORD_BAND: readonly [number, number] = [
  TOOLS_START,
  TOOLS_START + TOOLS_WORDS_TRAVEL,
];

export const TOOLS_LEFT_REVEAL: readonly (readonly [number, number])[] = [
  TOOLS_WORD_BAND,
];
export const TOOLS_RIGHT_REVEAL: readonly (readonly [number, number])[] = [
  TOOLS_WORD_BAND,
];

export const TOOLS_ACTORS: readonly SceneActor[] = [
  // The words. Entrance is the mask, so these carry only their exit — the same
  // arrangement as screen 1's lines.
  {
    id: 'tools-heading-left',
    enter: [0, 0],
    exit: TOOLS_EXIT,
    fromScale: 1,
    toX: -120,
    toScale: 1,
  },
  {
    id: 'tools-heading-right',
    enter: [0, 0],
    exit: TOOLS_EXIT,
    fromScale: 1,
    toX: 120,
    toScale: 1,
  },
  // The buttons — after the words, never with them, and both sides together.
  ...(['software', 'ai'] as const).map((which) => ({
    id: `tools-${which}`,
    enter: [TOOLS_LIST_START, TOOLS_LIST_START + 0.065] as const,
    exit: TOOLS_EXIT,
    fromY: 34,
    fromScale: 0.98,
    toY: -30,
    toScale: 1,
  })),
];

/**
 * ---------------------------------------------------------------------------
 * SCREEN 3 — EIGHT PLATES, ON THE TURN OF HER HEAD
 * ---------------------------------------------------------------------------
 * The cue is in the film. Tracking the head's horizontal centre frame by frame,
 * it holds at about 46% of the frame until t≈3.0s, swings right across the next
 * second and a half, and settles at 59% by t≈4.5s. Over a 6.42s clip that is
 * **progress 0.47 → 0.70**.
 *
 * So the plates begin arriving at {@link PLATES_START} — just after the swing
 * begins, with the tool panels already leaving — and the last one lands as her
 * head comes to rest. The scene and the performance are the same movement,
 * which is the whole reason for scrubbing a film rather than playing one.
 *
 * ⚠️ **Structure only.** The eight plates have no content yet; Angela is
 * sending it separately. They are numbered placeholders that say so.
 */
/**
 * ⚠️ The cue is her **eyes**, not her head.
 *
 * An earlier version started the plates on the head's turn, which the frames
 * put at t≈3.0s. Sampling the eye region at 5fps shows the gaze leaves the lens
 * a good three-quarters of a second before that — she is already looking away
 * at t≈2.2s while her head is still square to camera. Anchoring to the head is
 * why this read as arriving late: the interface answered the slower half of the
 * movement.
 *
 * t=2.2s over a 6.42s clip is progress 0.343, and that is where the plates now
 * begin — the instant the look starts to go, not once it has gone.
 */
/**
 * The cards catch screen 2 as it goes.
 *
 * They start a hair *before* the tools have finished leaving — 0.015 of
 * progress, about a tenth of a second of film — so the two overlap by the width
 * of a blink rather than leaving a blank stage between them. Any earlier and
 * the words would still be legibly on screen; any later and the screen empties
 * before the cards arrive.
 */
/**
 * Screen 3's two words — «опыт работы» and «2012–2022».
 *
 * Same guides, same type, same mechanic as «Программы» / «Нейросети»: one band
 * for both so they open together, the left one left-to-right and the right one
 * right-to-left. They lead the screen; the cards follow once they are open.
 */
export const EXPERIENCE_HEADINGS = ['опыт работы', '2012–2022'] as const;

const EXP_WORDS_BAND: readonly [number, number] = [0.4, 0.455];
const EXP_WORDS_HOLD = 0.015;

export const EXP_LEFT_REVEAL: readonly (readonly [number, number])[] = [EXP_WORDS_BAND];
export const EXP_RIGHT_REVEAL: readonly (readonly [number, number])[] = [EXP_WORDS_BAND];

/**
 * The cards, after the words.
 *
 * They start once both words are fully open and have held for
 * {@link EXP_WORDS_HOLD} — a short, deliberate interval rather than a
 * simultaneous arrival, so the screen reads as "title, then work".
 */
const PLATES_ENTER: readonly [number, number] = [
  EXP_WORDS_BAND[1] + EXP_WORDS_HOLD,
  EXP_WORDS_BAND[1] + EXP_WORDS_HOLD + 0.09,
];
/**
 * Screen 3 leaves **on the turn of her head**.
 *
 * Tracked frame by frame, the head's horizontal centre sits at 49.6% of the
 * frame at t=3.2s and then climbs steadily — 51.4 at 3.5, 53.0 at 3.7, 55.3 at
 * 3.9 — so the visible swing to her right is under way from about t=3.85s.
 * Over a 6.42s clip that is progress 0.60, and that is where the cards and both
 * words start going. Not once she has turned: as she starts to.
 *
 * One band for all of them — the two grids and the two words — so the whole
 * screen leaves as a single movement with no stagger anywhere in it.
 */
const PLATES_EXIT: readonly [number, number] = [0.6, 0.68];

/** How many squares in each of the two grids. Two rows of two, per side. */
export const PLATES_PER_SIDE = 4;

/**
 * Screen 3's actors — **one per grid, not one per square**.
 *
 * The eight arrive together, so the two 2 × 2 grids animate as single objects.
 * That is stronger than eight actors sharing a band: identical is guaranteed by
 * there being one transform, not by two numbers happening to match.
 */
export const EXPERIENCE_ACTORS: readonly SceneActor[] = [
  // The two words. Entrance is a mask, so these carry only their exit — the
  // same arrangement as every other display line in the scene.
  ...(['left', 'right'] as const).map((side, index) => ({
    id: `exp-heading-${side}`,
    enter: [0, 0] as const,
    exit: PLATES_EXIT,
    fromScale: 1,
    toX: index === 0 ? -120 : 120,
    toScale: 1,
  })),
  ...(['left', 'right'] as const).map((side) => ({
    id: `plates-${side}`,
    enter: PLATES_ENTER,
    exit: PLATES_EXIT,
    fromY: 44,
    fromScale: 0.97,
  })),
];

/**
 * ---------------------------------------------------------------------------
 * SCREEN 4 — THE RECENT YEARS
 * ---------------------------------------------------------------------------
 * Starts where screen 3 finishes leaving, with no overlap: the eight cards and
 * their two words are gone by the end of {@link PLATES_EXIT}, and this begins on
 * that frame. The years and the two large cards arrive **together**, and the
 * words use the same mirrored mask as every other display line in the scene.
 */
export const RECENT_YEARS = ['2022–2024', '2024–2026'] as const;

const RECENT_START = PLATES_EXIT[1];
const RECENT_BAND: readonly [number, number] = [RECENT_START, RECENT_START + 0.08];
const RECENT_EXIT: readonly [number, number] = [0.78, 0.84];

export const RECENT_LEFT_REVEAL: readonly (readonly [number, number])[] = [RECENT_BAND];
export const RECENT_RIGHT_REVEAL: readonly (readonly [number, number])[] = [RECENT_BAND];

export const RECENT_ACTORS: readonly SceneActor[] = [
  // The two years — entrance is the mask, so these carry only their exit.
  ...(['left', 'right'] as const).map((side, index) => ({
    id: `recent-word-${side}`,
    enter: [0, 0] as const,
    exit: RECENT_EXIT,
    fromScale: 1,
    toX: index === 0 ? -120 : 120,
    toScale: 1,
  })),
  // The two cards, on the same band as the words above them.
  ...(['left', 'right'] as const).map((side) => ({
    id: `recent-card-${side}`,
    enter: RECENT_BAND,
    exit: RECENT_EXIT,
    fromY: 44,
    fromScale: 0.97,
  })),
];

/**
 * ---------------------------------------------------------------------------
 * SCREEN 5 — FREELANCE, AND HOW TO REACH HER
 * ---------------------------------------------------------------------------
 * Begins where screen 4 finishes leaving. Left: «2026» and one large panel, the
 * same size and glass as the Tanuki card. Right: «контакты», the four
 * destinations, then the portfolio download.
 *
 * The two words use the scene's usual mirrored mask. Everything after them is
 * ordered rather than simultaneous — panel, then contacts, then the button —
 * so the screen assembles top-down under the scroll.
 *
 * Nothing here has an `exit`: this is the last state, and it holds to the end
 * of the track. Combined with the half-viewport the hook keeps in reserve past
 * progress 1, the button is settled well before the track runs out and cannot
 * twitch on any further wheel.
 */
export const FINALE_WORDS = ['2026', 'контакты'] as const;

const FINALE_START = RECENT_EXIT[1];
const FINALE_WORD_BAND: readonly [number, number] = [FINALE_START, FINALE_START + 0.05];

export const FINALE_LEFT_REVEAL: readonly (readonly [number, number])[] = [
  FINALE_WORD_BAND,
];
export const FINALE_RIGHT_REVEAL: readonly (readonly [number, number])[] = [
  FINALE_WORD_BAND,
];

export const FINALE_ACTORS: readonly SceneActor[] = [
  ...(['left', 'right'] as const).map((side, index) => ({
    id: `finale-word-${side}`,
    enter: [0, 0] as const,
    fromScale: 1,
    toX: index === 0 ? -120 : 120,
    toScale: 1,
  })),
  { id: 'finale-card', enter: [FINALE_START + 0.025, FINALE_START + 0.075], fromY: 44 },
  {
    id: 'finale-contacts',
    enter: [FINALE_START + 0.045, FINALE_START + 0.095],
    fromY: 34,
  },
  { id: 'finale-cta', enter: [FINALE_START + 0.07, FINALE_START + 0.115], fromY: 30 },
  // The client strip — the very last thing to arrive, at the foot of the scene.
  // Last in, and it must **finish before progress 1** — a band that ran past
  // the end would leave the strip half-faded at the bottom of the track.
  { id: 'finale-marquee', enter: [FINALE_START + 0.105, FINALE_START + 0.15], fromY: 24 },
];

/** Placeholder labels. Replaced wholesale when Angela sends the real copy. */
export const SCENE_COPY = {
  // `greetingTitle` / `greetingLine` lived here for screen 1's headline. The
  // headline was removed on request, so the placeholders went with it rather
  // than being left behind for something to pick up by accident.
  softwareLabel: 'программы',
  aiLabel: 'нейросети',
  cta: 'Скачать PDF-резюме',
  /**
   * The CV itself — `public/documents/Angela_Lobanova_CV.pdf`.
   *
   * ---------------------------------------------------------------------------
   * ONE CONSTANT, BOTH COMPOSITIONS
   * ---------------------------------------------------------------------------
   * The desktop scene and the phone scene are two different components with two
   * different buttons, and both read this. There is one file on disk and one
   * address for it; neither version can point somewhere the other does not.
   *
   * ⚠️ **Not `/resume/…`**, which is the obvious place and the wrong one: the
   * app already routes `/resume`, and a static host that rewrites `/resume/*`
   * to `index.html` would serve the page instead of the file. `documents/` sits
   * beside `media/`, `logos/` and `projects/` in `public/` and collides with no
   * route.
   *
   * The file name is also the downloaded name — the `download` attribute takes
   * it from the URL's last segment — so renaming the file here renames what the
   * visitor saves.
   */
  ctaHref: '/documents/Angela_Lobanova_CV.pdf',
  placeholderItem: 'placeholder',
} as const;
