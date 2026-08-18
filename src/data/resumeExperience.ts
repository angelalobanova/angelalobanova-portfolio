/**
 * Angela's work history — **her copy, verbatim**.
 *
 * Content only. Nothing here knows how it is laid out, so companies, years,
 * headlines, descriptions and links can all be edited without touching a line
 * of JSX.
 *
 * ---------------------------------------------------------------------------
 * RULES FOR EDITING
 * ---------------------------------------------------------------------------
 * - The descriptions are Angela's own words and are not to be shortened,
 *   rewritten or "tightened". If one no longer fits its card, the card changes,
 *   not the sentence.
 * - `url` is `null` where she has not supplied an address. **Never invent one.**
 *   A null URL renders the site label as plain text rather than as a link that
 *   goes nowhere.
 * - Order is chronological and is the order they appear on screen: the first
 *   four fill the left grid, the last four the right.
 */
export interface ExperienceEntry {
  readonly id: string;
  /** The company, as she writes it. The largest thing on the card. */
  readonly company: string;
  /** The years, exactly as given — an en dash, not a hyphen. */
  readonly years: string;
  /**
   * What the job was, **one entry per line**.
   *
   * Lines, not a sentence that happens to wrap: the break is Angela's, and no
   * width or font change can move it. The eight square cards all carry two, so
   * they reserve the same height as each other; the wide cards may carry one.
   */
  readonly headline: readonly string[];
  /**
   * Her description, **one entry per paragraph**.
   *
   * The eight square cards carry one; the two wide cards carry two, which is
   * what gives them their matching two-and-two shape. The split is content, so
   * the component never has to guess where a paragraph ends.
   */
  readonly description: readonly string[];
  /**
   * The label on the button at the foot of the card.
   *
   * Optional: omit both this and `url` and the card simply has no button —
   * which is the honest rendering for an entry that has no site at all, rather
   * than a pill that says nothing.
   */
  readonly siteLabel?: string;
  /** `null` until Angela supplies the address. Never guess. Omit with `siteLabel` for no button at all. */
  readonly url?: string | null;
}

export const EXPERIENCE: readonly ExperienceEntry[] = [
  {
    id: 'adrenalin',
    company: 'Adrenalin.ru',
    years: '2012–2014',
    headline: ['начало пути', 'в дизайне'],
    description: [
      'Старт профессиональной карьеры и первые проекты в графическом дизайне.',
    ],
    siteLabel: 'adrenalin.ru',
    url: 'https://www.adrenalin.ru/',
  },
  {
    id: 'qcyber',
    company: 'qcyber.ru',
    years: '2015–2017',
    headline: ['дизайн', 'digital-магазина'],
    description: [
      'Оформление сайта, товаров и рекламы, создание упаковки и полиграфических материалов.',
    ],
    siteLabel: 'q-cyber.ru',
    url: 'https://q-cyber.ru/',
  },
  {
    id: 'elikon',
    company: 'Elikon Design',
    years: '2017–2018',
    headline: ['полиграфия, презентации', 'и креативные решения'],
    description: [
      'Работа с материалами и образами в агентстве, где каждый проект требовал нового подхода.',
    ],
    siteLabel: 'Elikon Design',
    url: 'https://elikon-design.ru/',
  },
  {
    id: 'coca-cola',
    company: 'Coca-Cola HBC Russia',
    years: '2019–2021',
    headline: ['большой бренд.', 'большие задачи.'],
    description: [
      'POS-материалы и 3D-дизайн торгового оборудования для международного бренда.',
    ],
    siteLabel: 'Coca-Cola Russia',
    url: 'https://www.coca-colahellenic.com/',
  },
  {
    id: 'browxenna',
    company: 'BrowXenna',
    years: '2020',
    headline: ['дизайн выходит', 'за рамки статики'],
    description: [
      'Анимация, видеомонтаж и digital-дизайн — переход от статики к motion.',
    ],
    siteLabel: 'BrowXenna',
    url: 'https://browxenna.ru/',
  },
  {
    id: 'breggfast',
    company: 'BreggFast',
    years: '2021',
    headline: ['разработка различных', 'упаковок'],
    description: [
      'Иллюстрации и визуальные концепции для продуктов и брендов — от идеи до готового решения.',
    ],
    siteLabel: 'BreggFast',
    url: 'https://breggfast.agency/',
  },
  {
    id: 'sibir',
    company: 'Сибирская Коллекция',
    years: '2021',
    headline: ['один дизайнер —', 'весь маркетинг'],
    description: ['Весь визуальный контур маркетинга — от полиграфии до промо-кампаний.'],
    siteLabel: 'Сибирская Коллекция',
    url: 'https://www.sibircollection.ru/',
  },
  {
    id: 'vmlyr',
    company: 'VMLYRCommerce',
    years: '2021–2022',
    headline: ['международный', 'уровень'],
    description: [
      'Упаковочные проекты для крупных международных брендов в составе WPP Group.',
    ],
    siteLabel: 'VMLYRCommerce',
    url: 'https://www.vml.com/',
  },
];

/**
 * Screen 4 — the two recent roles.
 *
 * Angela's copy, verbatim, on the same rules as {@link EXPERIENCE}: the
 * descriptions are hers and are not to be rewritten, and a `null` url renders
 * the pill unlinked rather than inventing an address.
 */
export const RECENT_EXPERIENCE: readonly ExperienceEntry[] = [
  {
    id: 'recent-left',
    company: 'Tanuki Family',
    years: '2022–2024',
    headline: ['арт-директор'],
    description: [
      'Развитие визуального стиля четырёх разных брендов, рекламных материалов, digital-коммуникаций и контента.',
      'Управление командой дизайнеров, распределение задач и обучение команды работе с нейросетями.',
    ],
    siteLabel: 'tanukifamily.ru',
    url: 'https://tanukifamily.ru/',
  },
  {
    id: 'recent-right',
    company: 'Six Figures Group',
    years: '2024–2026',
    headline: ['ведущий креативный дизайнер'],
    description: [
      'Разработка упаковок, игрушек и торговых дисплеев для сетей X5 Retail Group и других торговых проектов. Работа с различными форматами и графическими задачами.',
      'Создание презентаций и визуальных материалов, полностью удалённая работа над проектами компании и взаимодействие с командой на всех этапах.',
    ],
    siteLabel: 'sixfigures.ru',
    url: 'https://sixfigures.ru/',
  },
];

/**
 * Screen 5's left card — the freelance years.
 *
 * Angela's copy, verbatim, on the same rules as {@link EXPERIENCE}.
 */
export const FREELANCE: ExperienceEntry = {
  id: 'freelance',
  company: 'фриланс',
  years: '2026',
  headline: ['разные форматы и задачи'],
  /**
   * Four paragraphs, and no company named in any of them.
   *
   * The card used to list clients — «Абрау Дюрсо», «Сусан Групп»,
   * «Союзмультфильм» — which read as a shorter version of the employment
   * history above it. This block answers a different question: what she does
   * now and that she is open to work. The client names live in the projects.
   *
   * One authored break, in the second paragraph: «и storytelling в одном
   * решении» starts its own line. The block is `whitespace-pre-line`, so the
   * `\n` is a hard break and lands in the same place at every width — which is
   * the point, rather than nudging the card until the measure happens to break
   * there. Every other line is still the measure's to choose.
   */
  description: [
    'Работаю как независимый дизайнер и AI-креатор, сотрудничая с брендами и командами над визуальными задачами разного масштаба.',
    'Создаю концепции, фото- и видеоконтент, развиваю визуальные системы, использую AI как часть творческого процесса и соединяю дизайн, технологию\nи storytelling в одном решении.',
    'От первых идей и экспериментов до готовых материалов для digital и offline — люблю собирать проекты целиком и находить для каждой задачи своё визуальное решение.',
    'Открыта к новым проектам и с удовольствием поработаю вместе.',
  ],
  // No site: freelance is not a company, so the card carries no button.
};
