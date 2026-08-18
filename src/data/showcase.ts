/**
 * Showcase assembly and choreography.
 *
 * A showcase is **discovered, not written**. The tabs and everything in them
 * come from whatever is sitting in `src/projects/<slug>/`, so adding a picture
 * to a folder adds it to the site and removing one removes it — see
 * `projectMedia.ts` for how, and `src/projects/README.md` for the layout.
 *
 * What is authored here is only what a filesystem cannot supply: the display
 * number, the year, and the written introduction.
 */

import type {
  Project,
  ProjectShowcase,
  ShowcaseBlock,
  ShowcaseTab,
  ShowcaseTabLayout,
} from '@/types';

import { PLACEHOLDER_IMAGE_SRC } from './placeholders';
import { getProjectMedia, type MediaSection } from './projectMedia';

/* -------------------------------------------------------------------------- */
/* Choreography                                                               */
/* -------------------------------------------------------------------------- */

/**
 * The opening sequence, in seconds.
 *
 * Read this as a score: every value is a position or a length on one GSAP
 * timeline, and closing is that same timeline reversed, so the two can never
 * drift apart. The whole thing runs a little under two seconds — "slow,
 * deliberate and expensive" is the brief, and anything under a second reads as
 * a UI transition rather than a display opening.
 */
export const SHOWCASE_MOTION = {
  /** Step 1 — the hero recedes. Starts immediately and underlaps everything. */
  heroDurationSeconds: 1.1,
  /** How far the composition slides left, as a fraction of the viewport width. */
  heroShiftFraction: 0.14,
  heroBlurPx: 18,
  heroBrightness: 0.42,

  /** Step 2 — the glass edge. */
  edgeAtSeconds: 0.18,
  edgeDurationSeconds: 0.34,
  /** The edge holds alone for this long before the panel starts unfolding. */
  edgeHoldSeconds: 0.2,
  edgeFadeSeconds: 0.4,

  /** Step 3 — the panel unfolds leftward out of the edge. */
  panelAtSeconds: 0.52,
  panelDurationSeconds: 1.15,

  /** The contents settle in after the glass has travelled most of its way. */
  contentAtSeconds: 0.95,
  contentDurationSeconds: 0.7,
  contentStaggerSeconds: 0.05,
  contentRisePx: 22,

  /** Tab switching — fade plus a slight slide, nothing more. */
  tabDurationSeconds: 0.42,
  tabSlidePx: 14,
} as const;

/**
 * Panel geometry.
 *
 * The reference puts the panel's left edge just clear of the information
 * column and runs it almost to the right edge of the screen: 34.6 % → 98.3 %
 * of the viewport, which is 63.7 % wide and sits inside the 60–65 % the brief
 * asks for. `leftGapPx` is the clearance the brief specifies between the panel
 * and the information column.
 */
export const SHOWCASE_PANEL = {
  /**
   * Share of the viewport the panel occupies.
   *
   * Grown 15% from the 0.62 that matched the reference, at Angela's request —
   * the left edge moves out, the right edge does not, because the geometry is
   * anchored to `rightInsetPx` and the width is subtracted from it.
   *
   * At 1440px this puts the left edge ~7px clear of the `leftGapPx` floor, so
   * the information column is still not overlapped — but there is now very
   * little slack. Going much past this will start clamping on narrow windows.
   */
  widthFraction: 0.713,
  /**
   * Minimum clearance between the panel and the information column.
   *
   * A floor, not a target. The brief asks for both a 60–65% panel and ~10px of
   * clearance, and on this layout those disagree: the information column
   * shrink-wraps its text, so honouring 10px exactly would push the panel out
   * to 66% and past the range. The reference itself leaves roughly 230px. So
   * the width leads, and this only bites on a viewport narrow enough that the
   * panel would otherwise reach the column — where overlapping would be the
   * worse failure.
   */
  leftGapPx: 10,
  /** Inset from the right edge of the viewport. */
  rightInsetPx: 30,
  /** Inset from the top and bottom. */
  blockInsetPx: 36,
  /**
   * Clearance between the primary navigation and the top of the panel.
   *
   * The panel's top is `max(blockInsetPx, navBottom + navGapPx)`, measured from
   * the nav rail itself rather than assumed — the rail's height moves with the
   * type scale, so a fixed top would drift back into it on another viewport.
   * 28px is the middle of the 24–32px asked for.
   */
  navGapPx: 28,
  /** Width of the glass edge in step 2 — the brief asks for 1–2 px. */
  edgeWidthPx: 2,
  /**
   * The same panel on a phone.
   *
   * -------------------------------------------------------------------------
   * WHY THE FIGURES ABOVE CANNOT SIMPLY BE SCALED DOWN
   * -------------------------------------------------------------------------
   * The desktop geometry is a *width taken off the right edge*, floored by the
   * information column's right edge. On a 390px screen the column's own floor
   * is already past where the panel's left edge would be, so the floor wins,
   * `width = right - left` comes out at or below zero, and the media region is
   * literally 0px wide — nothing is visible at all. That is not a panel that
   * needs adjusting; it is a rule that has no answer at this size.
   *
   * So below `breakpointPx` the geometry is a different rule: a full-bleed
   * sheet inset equally on both sides, from just under the navigation down to
   * just above the bottom edge. No fraction, no floor, no column to clear —
   * because below this width the two columns are stacked and there is nothing
   * beside the panel to avoid.
   *
   * `breakpointPx` is Tailwind's `md`, so the class-level branches in
   * `ProjectOverlay` and the measured branch here change over at exactly the
   * same width. Two mechanisms, one number.
   */
  mobile: {
    breakpointPx: 768,
    /** Inset on both sides. Small: the media is the point, not the margin. */
    inlineInsetPx: 12,
    /** Bottom inset, matching the sides. */
    bottomInsetPx: 12,
    /**
     * Clearance under the navigation. Tighter than the desktop's 28px because
     * the phone's vertical budget is the scarce one — the rail is already a
     * separate layer visually, and 12px is enough to read as one.
     */
    navGapPx: 12,
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Authored copy                                                              */
/* -------------------------------------------------------------------------- */

/** The words for a project. Everything else is discovered. */
interface ShowcaseCopy {
  /**
   * Every field is optional, and deliberately so. A project may have a
   * confirmed year long before it has a written introduction, or a full
   * write-up while the year is still unknown — and the alternative, filling in
   * whichever is missing to satisfy the type, would mean inventing fact.
   * `getShowcase` falls back to the project's own record for all three.
   */
  readonly year?: string;
  readonly tagline?: string;
  readonly body?: readonly ShowcaseBlock[];
  /** See {@link ProjectShowcase.bodySpacing}. Only a long description needs it. */
  readonly bodySpacing?: 'roomy';
  /** See {@link ProjectShowcase.link}. Only a project with somewhere to point. */
  readonly link?: { readonly label: string; readonly url: string };
}

/** Angela's own copy, verbatim. */
const COPY: Readonly<Record<string, ShowcaseCopy>> = {
  yokimi: {
    year: '2026',
    tagline: 'Продукт для федеральной сети «Пятерочка»',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`. One or two per block, on the name, the
    // client and the direction of the work; never a whole sentence, so the
    // column can be scanned without the emphasis becoming the texture.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: '**Йокими** — комплексный проект по созданию коллекции игрушек, упаковки и торгового оборудования для федеральной сети **«Пятерочка»**.',
      },
      {
        kind: 'paragraph',
        text: 'Я участвовала в проекте на всех этапах — от разработки первых концепций и поиска визуального образа до создания готовых макетов, **3D-визуализаций** и подготовки материалов к производству. Важно было не только создать привлекательный визуальный продукт, но и учесть особенности **массового производства**, требования **ритейла** и то, как коллекция будет выглядеть непосредственно в торговом пространстве.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **коллекций игрушек**',
          'дизайном **упаковки** и сопутствующих материалов',
          'разработкой **торговых дисплеев и оборудования**',
          'созданием **рекламных материалов и POSM**',
          '**3D-визуализацией** продукции',
          'подготовкой файлов **к печати и производству**',
          'разработкой визуальных решений для **мерчандайзинга**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было соединить привлекательный дизайн и **коммерческую эффективность** с реальными требованиями производства и розничной среды.',
      },
      {
        kind: 'paragraph',
        text: 'Проект объединил **промышленный и графический дизайн**, упаковку, мерчандайзинг и 3D-визуализацию — от первой идеи до готового продукта, который выходит на полку **федеральной торговой сети**.',
      },
    ],
  },
  tanuki: {
    year: '2022–2024',
    tagline: 'AI-креативы и арт-дирекшн для одной из крупнейших ресторанных сетей',
    // Six paragraphs and a fourteen-item list — long enough that the default
    // rhythm reads as one unbroken column.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: '**Tanuki Family** объединяет несколько ресторанных брендов: **«Тануки»**, **«Каспийка»**, **TVOЯ Pizza** и **«Ёрш»**.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках работы в Tanuki Family я прошла путь от дизайнера до **арт-директора**, возглавив команду дизайнеров и отвечая за развитие визуальной коммуникации брендов. Одним из ключевых направлений моей работы стало внедрение **генеративного AI** в дизайн-процессы и обучение команды работе с **нейросетями** для создания коммерческого контента.',
      },
      {
        kind: 'paragraph',
        text: 'Мы использовали AI для разработки **рекламных креативов и визуальных концепций**, сезонных меню, визуализации блюд и напитков, создания персонажей, оформления коллабораций и подготовки материалов для digital- и офлайн-коммуникации.',
      },
      {
        kind: 'paragraph',
        text: 'Помимо AI-направления, я занималась разработкой концепций **сезонных меню**, которые обновлялись два раза в год для «Тануки» и «Ёрш», созданием видеоконтента для digital-экранов и больших форматов в торговых центрах и ресторанах Tanuki Family. Также курировала **съёмки еды** для меню, руководила работой фотографов, взаимодействовала с **SMM-командой**, занималась **брендингом**, **упаковкой** и подготовкой печатных материалов, включая контроль производства и выпуска меню.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занималась:' },
      {
        kind: 'list',
        items: [
          'руководством командой дизайнеров и **арт-дирекцией**',
          'внедрением **искусственного интеллекта** в дизайн-процессы',
          'обучением команды работе с **нейросетями**',
          'разработкой **рекламных кампаний и креативных концепций**',
          'созданием визуалов для меню, напитков и еды',
          'разработкой **персонажей** и визуалов для коллабораций',
          'разработкой **сезонных меню** для «Тануки» и «Ёрш»',
          'созданием **видео для digital-экранов** и больших форматов',
          'организацией и контролем **съёмок еды**',
          'руководством фотографами на съёмках',
          'взаимодействием с **SMM-командой** по созданию контента',
          'разработкой **брендинга и упаковки**',
          'подготовкой макетов **к печати** и контролем производства',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было соединить сильную визуальную коммуникацию, работу команды и современные **AI-инструменты**, чтобы ускорить производство креативов, повысить качество контента и расширить визуальные возможности брендов.',
      },
    ],
  },
  /**
   * Project 04 — Angela's copy, verbatim.
   *
   * One tool is named, «Seedance 2.5», because that is the one she works in;
   * the rest stay "разные нейросети" on purpose. No figure appears here — the
   * numbers live in the screenshots the «Статистика» section is waiting for,
   * and inventing any would be inventing results.
   */
  'coming-soon-ai-commercial': {
    year: '2025–2026',
    /** Where the Reels actually live. Angela's own account. */
    link: {
      label: 'Смотреть рилс в Инстаграм',
      url: 'https://www.instagram.com/angelalobanova/',
    },
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Я создаю **AI-контент** для социальных сетей и **digital-платформ** — от идеи и разработки визуальной концепции до готовых фото и видео.',
      },
      {
        kind: 'paragraph',
        text: 'Мои **Reels** создаются с помощью разных нейросетей, в основном с помощью **Seedance 2.5**, и регулярно набирают **миллионные просмотры**. Контент живёт не только как визуальный эксперимент, но и работает на реальную аудиторию: отдельные ролики получают миллионы просмотров и продолжают набирать охваты ежедневно.',
      },
      {
        kind: 'paragraph',
        text: 'В проекте собраны разные форматы **AI-контента** и визуальные эксперименты: от стилизованной **3D-анимации и персонажей** до коротких видео для социальных сетей.',
      },
      {
        kind: 'paragraph',
        text: 'Результаты и динамику просмотров можно увидеть в разделе **«Статистика»** — там собраны скриншоты реальных показателей Reels.',
      },
    ],
  },
  soyuzmultfilm: {
    year: '2026',
    tagline: 'AI-видео и генеративный контент\nдля легендарной анимационной студии',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // No tool is named anywhere now: the previous copy listed three by name,
    // and this one describes the work instead. The NDA is stated and nothing
    // covered by it is described — the paragraph says only that most of the
    // material cannot be shown.
    //
    // Three spans she pasted ran long and are split per her own accent list,
    // which names «топ-50 лучших работ», «более чем 10 000 заявок» and
    // «AI-видеоролика» separately. Not a word is changed; only where the
    // emphasis starts and stops.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках конкурса **«Ну, ИИ, погоди!»**, посвящённого 90-летию **«Союзмультфильма»**, я создала AI-видеоролик, который вошёл в **топ-50 лучших работ** из **более чем 10 000 заявок**.',
      },
      {
        kind: 'paragraph',
        text: 'После участия в **Слёте аниматоров 2026** началось моё сотрудничество с «Союзмультфильмом». Сейчас я создаю для студии визуальный и видеоконтент с использованием технологий **искусственного интеллекта**. Большая часть выполненных материалов не может быть опубликована в портфолио в соответствии с подписанным **NDA**.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках конкурса и последующего сотрудничества я работала над созданием AI-видео, генерацией изображений, визуальными концепциями и анимацией, используя современные инструменты генеративного AI.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'созданием **AI-видеоролика** для конкурса **«Ну, ИИ, погоди!»**',
          'разработкой **визуальных концепций** с использованием **генеративного AI**',
          'созданием AI-изображений и визуальных материалов',
          'анимацией и производством **AI-видео**',
          'разработкой контента для дальнейшего использования **«Союзмультфильмом»**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было исследовать возможности современных AI-инструментов для создания **анимационного и визуального контента**, сохраняя характерную эмоциональность и визуальную выразительность, соответствующие бренду студии.',
      },
    ],
  },
  stoika: {
    year: '2026',
    tagline: 'Коллекции игрушек и торговое оборудование',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // ⚠️ «Пятёрочка» is spelled with `ё` here, as she wrote it — which is the
    // brand's own spelling, and the opposite of the `е` used elsewhere on the
    // site. Flagged rather than reconciled: the other four places are hers to
    // decide, not mine to guess at.
    //
    // The section opens with a sentence rather than with the list, so the
    // reader knows what the project is before the inventory starts.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я участвовала в разработке большой коллекции игрушек и сопутствующих материалов для размещения в федеральной сети **«Пятёрочка»**.',
      },
      {
        kind: 'paragraph',
        text: 'Проект объединил несколько форматов коллекционных продуктов, разработанных в едином визуальном стиле и рассчитанных на массовый выпуск и размещение в торговой сети.',
      },
      { kind: 'lead-in', text: 'В рамках проекта были разработаны:' },
      {
        kind: 'list',
        items: [
          'коллекция из **7 брелоков**',
          'коллекция фигурок мальчиков — **6 персонажей**',
          'коллекция фигурок девочек — **6 персонажей**',
          'коллекция пластиковых фигурок-котиков для **шаров-сюрпризов**',
          'коллекция **нашивок**',
          'коллекция **стикеров**',
          'визуальное оформление коллекции и материалы для её представления в торговом пространстве',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Все элементы коллекции были разработаны в **единой визуальной системе**, чтобы разные форматы — от фигурок и брелоков до наклеек и нашивок — воспринимались как часть одного продукта.',
      },
      {
        kind: 'paragraph',
        text: 'Проект находится в стадии подготовки к запуску и планируется к выпуску в **сентябре 2026 года** во всех магазинах сети **«Пятёрочка»**.',
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать целостную, привлекательную и **коммерчески жизнеспособную коллекцию**, которая будет одинаково хорошо работать как на полке магазина, так и в формате небольших коллекционных продуктов.',
      },
    ],
  },
  'chico-roco': {
    year: '2026',
    tagline: 'Вселенная Dream Parasites',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // Two of the spans she pasted ran long — the venue clause, and four
    // deliverables in one emphasis. Split per her own accent list, which names
    // «Слёте аниматоров 2026» and «Сколково» separately and asks that large
    // fragments stay unemphasised. Not a word is changed; only where the
    // emphasis starts and stops.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках конкурса коллекционных игрушек **Chico Roco** я разработала авторскую концепцию вселенной **Dream Parasites** — проекта о персонажах, рождающихся из снов, эмоций, фантазий и внутренних переживаний человека.',
      },
      {
        kind: 'paragraph',
        text: 'Проект был представлен на **Слёте аниматоров 2026** в инновационном центре **«Сколково»**, где я презентовала **концепцию вселенной**, визуальный стиль персонажей и возможности её дальнейшего развития.',
      },
      {
        kind: 'paragraph',
        text: '**Dream Parasites** — это коллекция персонажей с собственными историями, характерами и уникальными визуальными образами. Каждый герой отражает отдельную эмоцию, состояние или сюжет из мира сновидений, формируя единую авторскую вселенную.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **концепт-арт персонажей**, **дизайн коллекционных фигурок**, презентационные материалы и **AI-визуализации** для презентации проекта перед жюри конкурса.',
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать узнаваемую визуальную вселенную, которая могла бы развиваться не только как серия персонажей и коллекционных фигурок, но и как самостоятельный креативный проект с потенциалом для дальнейшего расширения.',
      },
    ],
  },
  neoxid: {
    year: '2024',
    tagline: 'Электронные сигареты',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **3D-модели электронных сигарет** для двух новых линеек с различными вкусами.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельным направлением стал дизайн электронного дисплея устройства — интерфейса, который отображает **уровень заряда, режимы работы и основные элементы управления**.',
      },
      {
        kind: 'paragraph',
        text: 'Также я разработала **дизайн упаковки** для всей линейки продукции и подготовила печатные файлы к производству.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **3D-моделей электронных сигарет**',
          'созданием дизайна **дисплея и интерфейса устройства**',
          'разработкой **упаковки для всей линейки продукции**',
          'подготовкой макетов к **печати и производству**',
          'созданием визуальной системы для разных продуктов внутри линейки',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было объединить **продуктовый дизайн, цифровой интерфейс и упаковку** в единую визуальную систему, которая последовательно работает на уровне самого устройства, его интерфейса и конечного продукта на полке.',
      },
    ],
  },
  'chameleon-gin': {
    year: '2026',
    tagline: 'Gin Chameleon — Abrau-Durso',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The previous version named the tool used for the cards; this one says
    // «AI-инструменты» instead. The one long span she pasted — the retouching
    // and the illustrations together — is split per her own accent list, which
    // names them separately. Not a word is changed.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **промо-пак для бутылки джина «Хамелеон»**, включая визуальные материалы для продвижения продукта и оформления торговой коммуникации.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельным направлением стала разработка упаковки для игры **«Джинариум»** — коллекции из **98 игровых карточек**, созданных с использованием AI-инструментов. Для каждой карточки требовалось сохранить единый визуальный стиль и при этом сделать серию разнообразной и выразительной.',
      },
      {
        kind: 'paragraph',
        text: 'Также я разработала **дизайн палеты для размещения бутылок**, подготовила печатные файлы к производству и создала рекламный **Reels-ролик** для продвижения проекта.',
      },
      {
        kind: 'paragraph',
        text: 'Значительная часть работы была связана с **профессиональной ретушью фотографий бутылок** и созданием **AI-иллюстраций**. Для разных этапов проекта подбирались подходящие AI-инструменты, что позволило ускорить разработку и добиться более точного и качественного визуального результата.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **промо-пака для джина «Хамелеон»**',
          'дизайном упаковки для игры **«Джинариум»**',
          'созданием коллекции из **98 игровых карточек**',
          'разработкой **дизайна палеты**',
          'подготовкой файлов к **печати и производству**',
          'созданием рекламного **Reels**',
          'профессиональной **ретушью фотографий продукта**',
          'созданием **AI-иллюстраций**',
          'подбором **AI-инструментов** под конкретные задачи',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было объединить продуктовый дизайн, упаковку, AI-визуалы и рекламный контент в единую систему, которая работает одновременно для **продукта, игровой упаковки, торгового пространства и digital-коммуникации**.',
      },
    ],
  },
  'costa-coffee': {
    year: '2020',
    tagline: 'Дизайн постеров, персонажей, корпоративной презентации и POSM-материалов.',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **визуальные материалы для рекламной кампании Costa Coffee**, объединившие дизайн промо-плакатов, фирменных персонажей, POSM-материалов и корпоративной презентации в единую визуальную систему.',
      },
      {
        kind: 'paragraph',
        text: 'Задача заключалась в том, чтобы создать целостную коммуникацию для разных рекламных носителей и точек продаж, сохранив узнаваемый характер бренда и единый визуальный стиль во всех форматах.',
      },
      {
        kind: 'paragraph',
        text: 'Для проекта я также разработала **3D-визуализацию торговых стоек**, полностью смоделированных в **Blender**. Это позволило заранее проработать внешний вид оборудования и показать, как рекламная концепция будет выглядеть непосредственно в торговом пространстве.',
      },
      {
        kind: 'paragraph',
        text: 'Дизайн постеров, персонажей, презентации и POSM-материалов был разработан в **Adobe Photoshop и Adobe Illustrator**.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальной концепции рекламной кампании**',
          'дизайном **промо-плакатов**',
          'разработкой **фирменных персонажей**',
          'созданием **POSM-материалов**',
          'дизайном **корпоративной презентации**',
          '**3D-моделированием торговых стоек в Blender**',
          'подготовкой визуальных решений для **точек продаж**',
          'созданием единой визуальной системы для разных рекламных носителей',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было объединить рекламные материалы, персонажей, торговое оборудование и презентационные носители в **целостную визуальную систему**, которая одинаково хорошо работает в коммуникации бренда и непосредственно в пространстве точки продаж.',
      },
    ],
  },
  'claude-code': {
    year: '2026',
    tagline: 'Разработка с Claude Code',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The second and third paragraphs say outright what the section only
    // implied before: the clip in this project is the RYZE film, it was built
    // with Claude Code, and so was this site. Stated rather than left to be
    // inferred from the media.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Я разрабатываю цифровые проекты с помощью **Claude Code** — от AI-видео и интерактивных интерфейсов до современных сайтов, веб-приложений и автоматизированных решений.',
      },
      {
        kind: 'paragraph',
        text: 'Одним из примеров этой работы стало **видео для RYZE**, полностью разработанное с помощью Claude Code — от идеи и структуры ролика до анимации, реализации и финальной сборки.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельный пример — мой **сайт-портфолио**, который также полностью создан с помощью Claude Code. С его помощью я разработала структуру проекта, UX/UI, интерфейсы, анимации, работу с медиа, интерактивные элементы и логику взаимодействия.',
      },
      {
        kind: 'paragraph',
        text: 'В работе я использую AI не только для генерации контента, но и как полноценный инструмент разработки. Уверенно работаю с **Claude Code, ChatGPT и другими AI-инструментами**, комбинируя их в зависимости от задачи — от генерации идей и визуальных решений до написания кода и создания готового цифрового продукта.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занимаюсь:' },
      {
        kind: 'list',
        items: [
          'созданием **AI-видео**',
          'разработкой **сайтов и веб-приложений**',
          'проектированием **UX/UI**',
          'созданием интерактивных интерфейсов и анимаций',
          'написанием и редактированием кода с помощью **Claude Code**',
          'интеграцией изображений, видео и других медиа',
          'разработкой автоматизированных цифровых решений',
          'созданием полноценных цифровых продуктов с использованием AI',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главная идея проекта — показать, как AI может стать не просто инструментом генерации, а полноценной частью процесса разработки: **от идеи и концепции до работающего цифрового продукта**.',
      },
    ],
  },
  raznoye: {
    year: '2025',
    tagline: 'Разнообразие задач и форматов',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The third paragraph's span ran to eleven words — the whole sweep from
    // identity to print. Trimmed to «айдентики и упаковки», which is what her
    // accent list actually names; the rest of the sweep reads as prose.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Я занимаюсь **графическим дизайном более 10 лет** и за это время работала с широким спектром визуальных задач — от разработки логотипов и фирменного стиля до упаковки, рекламных конструкций, POSM-материалов, презентаций и других коммуникационных носителей.',
      },
      {
        kind: 'paragraph',
        text: 'В этом проекте собраны разные работы и визуальные решения, которые показывают широту моего опыта, диапазон задач и способность адаптировать дизайн под разные форматы, аудитории и цели.',
      },
      {
        kind: 'paragraph',
        text: 'Здесь представлены проекты из разных направлений графического дизайна — от **айдентики и упаковки** до рекламы, digital, полиграфии и визуальных материалов для бизнеса.',
      },
      {
        kind: 'paragraph',
        text: 'Каждая задача требует своего подхода: где-то важно создать узнаваемую визуальную систему, где-то — разработать выразительную рекламную коммуникацию, а где-то — подготовить сложный дизайн к реальному производству.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занимаюсь:' },
      {
        kind: 'list',
        items: [
          'разработкой **логотипов и фирменного стиля**',
          'созданием **упаковки**',
          'разработкой **POSM-материалов**',
          'дизайном **рекламных конструкций**',
          'созданием презентаций',
          'разработкой полиграфической продукции',
          'созданием digital- и рекламных материалов',
          'подготовкой макетов к **печати и производству**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Этот раздел показывает не отдельную специализацию, а **широту моего дизайнерского опыта** и способность работать с разными визуальными задачами — от идеи и концепции до готового коммерческого результата.',
      },
    ],
  },
  'coca-cola': {
    year: '2019–2021',
    /**
     * The two opening lines of Angela's text — «2019–2021» and «Coca-Cola HBC
     * Евразия — ведущий дизайнер» — are the year badge and this tagline. They
     * are not repeated as body paragraphs: the panel already prints both above
     * the prose, and printing them twice would read as a mistake.
     */
    tagline: 'Ведущий дизайнер в Coca-Cola HBC Евразия',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The record and the length are the two facts that carry this project, so
    // they are emphasised as facts — «30,71 метра», «Книгу рекордов России» —
    // rather than buried in the sentence that reports them.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В период работы в **Coca-Cola** я разрабатывала визуальные решения для торговых сетей, рекламных конструкций, POSM-материалов, презентаций и других коммуникационных материалов бренда.',
      },
      {
        kind: 'paragraph',
        text: 'Одним из наиболее масштабных проектов стал **«Транссибирский Новогодний экспресс Coca-Cola»** — коммерческий дисплей в форме новогоднего поезда, созданный для продвижения продукции бренда в торговом пространстве. Я разработала его дизайн и **3D-модель**, проработав конструкцию и визуальную подачу масштабного объекта.',
      },
      {
        kind: 'paragraph',
        text: 'Длина конструкции составила **30,71 метра**. Дисплей был установлен в Новосибирске и в январе 2020 года вошёл в **Книгу рекордов России** как самая длинная рекламная конструкция в одной торговой точке для продуктов питания.',
      },
      {
        kind: 'paragraph',
        text: 'Помимо Coca-Cola, я работала над визуальными материалами для других брендов компании, включая **«Швепс» и «Добрый»**, а также бренды, входившие в портфель **Мултон**.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой визуальных решений для **торговых сетей**',
          'дизайном **рекламных конструкций**',
          'разработкой **POSM-материалов**',
          'созданием **презентаций и коммуникационных материалов**',
          'разработкой дизайна и **3D-моделированием масштабных конструкций**',
          'созданием визуальных решений для брендов **Coca-Cola, «Швепс» и «Добрый»**',
          'разработкой материалов для брендов портфеля **Мултон**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создавать визуальные решения, которые одновременно работают на уровне **брендинга, рекламной коммуникации и реального торгового пространства** — от стандартных POSM-материалов до масштабных объектов, которые становятся заметной частью городской и коммерческой среды.',
      },
    ],
  },
  'abrau-mix': {
    year: '2026',
    tagline: 'Полиграфия и визуальные материалы для Абрау-Дюрсо',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The fourth paragraph's span is split at «до», per her accent list, which
    // names the idea-and-illustration half and the print-preparation half
    // separately. Not a word is changed.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Более полугода я сотрудничаю с брендом **Абрау-Дюрсо**, создавая разнообразные визуальные и полиграфические материалы для бренда и его продуктов.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках сотрудничества я разрабатываю **дизайн палет, упаковки, Key Visual**, рекламные и презентационные материалы, а также создаю и адаптирую визуальный контент под различные форматы и задачи бренда.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельное направление работы — создание визуальных материалов с использованием **нейросетей**. Я генерирую и дорабатываю иллюстрации, экспериментирую с различными визуальными стилями и адаптирую AI-контент под задачи бренда и его дальнейшее использование в дизайне.',
      },
      {
        kind: 'paragraph',
        text: 'Работа включает полный цикл — от разработки **визуальной идеи и создания иллюстраций** до **подготовки финальных макетов к печати** и адаптации материалов под различные коммуникационные форматы.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занимаюсь:' },
      {
        kind: 'list',
        items: [
          'разработкой **дизайна палет и упаковки**',
          'созданием **Key Visual**',
          'разработкой рекламных и презентационных материалов',
          'созданием и адаптацией визуального контента',
          'генерацией и доработкой **AI-иллюстраций**',
          'экспериментами с различными визуальными стилями',
          'подготовкой макетов к **печати и производству**',
          'адаптацией материалов под различные коммуникационные форматы',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей является создавать визуальные решения, которые одновременно соответствуют характеру бренда, работают в разных форматах и могут быть эффективно адаптированы от идеи и иллюстрации до готового печатного материала.',
      },
    ],
  },
  'coming-soon-packaging-design': {
    year: '2024–2026',
    tagline: 'AI-видео для брендов',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The previous version named four tools outright. This one names none: the
    // point of the section is the approach, not the software, and a list of
    // product names dates faster than the work does.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Более двух лет я создаю **AI-видео и Reels** для брендов и коммерческих проектов — от рекламных роликов и продуктовых видео до анимации, визуальных историй и контента для социальных сетей.',
      },
      {
        kind: 'paragraph',
        text: 'Работаю с задачей комплексно: от разработки **визуальной идеи и концепции** и создания исходных изображений до генерации, анимации, монтажа и финальной обработки видео. Подбираю подход и инструменты под конкретную задачу, визуальный стиль и формат будущего контента.',
      },
      {
        kind: 'paragraph',
        text: 'В этом разделе собраны примеры различных подходов к **AI-анимации и видеопродакшену** — от реалистичной продуктовой съёмки до стилизованной персонажной анимации, сложных визуальных сцен и коротких форматов для digital-платформ.',
      },
      {
        kind: 'paragraph',
        text: 'В работе использую различные AI-инструменты и комбинирую их в зависимости от задачи, создавая визуальный контент с разной степенью реализма, стилизации и сложности.',
      },
      {
        kind: 'paragraph',
        text: 'Каждый проект требует своего подхода к **визуальному стилю, движению, анимации и генерации контента**. Для меня AI — это не отдельный этап производства, а инструмент, который позволяет быстрее тестировать идеи, создавать нестандартные визуальные решения и доводить их до готового **коммерческого результата**.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занимаюсь:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальных концепций и сценарных идей**',
          'созданием исходных изображений и визуальных материалов',
          'генерацией **AI-видео**',
          'анимацией персонажей и объектов',
          'созданием продуктовых и рекламных роликов',
          'разработкой визуальных историй и digital-контента',
          'монтажом и финальной обработкой видео',
        ],
      },
    ],
  },
  'vmlyr-commerce': {
    year: '2023–2026',
    tagline: 'Презентации для брендов',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The fourth paragraph's span ran to fifteen words — the whole list of
    // what a deck can contain. Split into the three fragments her accent list
    // names, so the emphasis picks out the beginning, the renders and the
    // retail spaces rather than swallowing the sentence.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Я разрабатываю презентации для **разных брендов и бизнес-задач** — от структуры и стратегии до финального визуального оформления.',
      },
      {
        kind: 'paragraph',
        text: 'Работаю над проектом комплексно: структурирую информацию, выстраиваю **логику и сценарий презентации**, разрабатываю визуальную концепцию, создаю графику и инфографику, подбираю и оформляю визуальные материалы и прорабатываю финальный дизайн каждого слайда.',
      },
      {
        kind: 'paragraph',
        text: 'Создаю **коммерческие, брендовые и маркетинговые презентации**, презентации продуктов и услуг, материалы для клиентов и партнёров, торговых сетей, выставок и мероприятий, а также коммерческие предложения с визуализацией торговых пространств и стендов.',
      },
      {
        kind: 'paragraph',
        text: 'В зависимости от задачи презентация может включать **стратегию, позиционирование, анализ**, ассортимент, преимущества продукта, концепцию бренда, рекламные материалы, **3D-визуализации**, оформление **торговых пространств и стендов**.',
      },
      { kind: 'lead-in', text: 'В рамках работы я занимаюсь:' },
      {
        kind: 'list',
        items: [
          'разработкой **структуры и сценария презентации**',
          'формированием **визуальной концепции**',
          'созданием графики и **инфографики**',
          'разработкой коммерческих и **бренд-презентаций**',
          'созданием презентаций продуктов и услуг',
          'разработкой **коммерческих предложений**',
          'созданием презентаций для **торговых сетей, выставок и мероприятий**',
          'визуализацией **торговых пространств и стендов**',
          'созданием и оформлением **3D-рендеров**',
          'подготовкой финального дизайна и материалов для презентации',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей является превратить большой объём информации в **понятную визуальную историю**, которая помогает презентовать продукт, бренд или коммерческое предложение и работает на конкретную бизнес-задачу.',
      },
    ],
  },
  'monstro-mix': {
    year: '2024',
    tagline: 'Monstro Движ — дизайн настольной игры для «Десятого королевства»',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // MidJourney is named here on purpose — it is how the characters were
    // made, and Angela's accent list calls for it. Other projects drop tool
    // names; this one keeps the single one that is part of the story.
    //
    // The closing span stops at «Детском мире», per her accent list, rather
    // than running on through «и других магазинах игрушек».
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Для бренда **«Десятое королевство»** я разработала дизайн настольной игры **«Monstro Движ»** — от визуальной концепции и упаковки до персонажей, игровых карточек и других материалов для игрового процесса.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **дизайн упаковки настольной игры** и создала единую визуальную систему, которая объединила персонажей, иллюстрации, игровую механику и графические элементы.',
      },
      {
        kind: 'paragraph',
        text: 'Для игры было создано **пять оригинальных персонажей**. Каждый персонаж получил собственный характер и узнаваемый визуальный образ. Персонажи были сгенерированы с помощью **MidJourney**, а затем доработаны, адаптированы и приведены к единой стилистике проекта.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельным направлением стал дизайн **игровых карточек**, в котором персонажи, иллюстрации и графические элементы были объединены в целостную систему, поддерживающую визуальный характер игры и её механику.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальной концепции игры**',
          'дизайном **упаковки настольной игры**',
          'созданием **пяти оригинальных персонажей**',
          'генерацией и доработкой персонажей в **MidJourney**',
          'разработкой **игровых карточек**',
          'созданием иллюстраций и графических элементов',
          'формированием единой **визуальной системы игры**',
          'подготовкой материалов для дальнейшего производства',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать узнаваемый визуальный мир игры, в котором **персонажи, упаковка и игровые материалы** работают как единая система и формируют характер «Monstro Движ».',
      },
      {
        kind: 'paragraph',
        text: 'Игра **«Monstro Движ»** продаётся на **Ozon, в «Детском мире»** и других магазинах игрушек.',
      },
    ],
  },
  'fluffy-bites': {
    // ⚠️ No year. Angela has not confirmed one, so the project falls back to
    // its record's placeholder rather than having a plausible year invented.
    tagline: 'Дизайн упаковки и визуальной идентичности',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **визуальную концепцию и дизайн линейки из четырёх упаковок**. Для каждой упаковки был создан отдельный **персонаж**, который стал ключевым визуальным элементом и помог сформировать индивидуальный характер каждого продукта.',
      },
      {
        kind: 'paragraph',
        text: 'Помимо дизайна упаковки, я разработала **логотип и единую графическую систему**, объединяющую всю линейку. Персонажи и иллюстративные элементы создавались специально для проекта и были адаптированы для использования не только на упаковке, но и в других коммуникационных материалах.',
      },
      {
        kind: 'paragraph',
        text: 'Особое внимание было уделено тому, чтобы каждый продукт имел собственный характер, но при этом вся линейка воспринималась как единый узнаваемый бренд.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальной концепции линейки**',
          'дизайном **четырёх упаковок**',
          'созданием **персонажей для каждого продукта**',
          'разработкой **логотипа**',
          'созданием иллюстраций и графических элементов',
          'формированием **единой визуальной системы**',
          'адаптацией персонажей и графики для упаковки и других коммуникационных материалов',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать цельную айдентику, в которой **упаковка, персонажи, логотип и графические элементы** работают как единая система и при этом позволяют каждому продукту иметь собственный характер.',
      },
    ],
  },
  carazzo: {
    year: '2026',
    tagline: 'Дизайн упаковки кофейных леденцов',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // Two spans follow her accent list rather than the markers she pasted: the
    // opening one stops at «упаковку» instead of running to the end of the
    // clause, and the closing sentence emphasises «цельная упаковочная
    // система» rather than the seven-word enumeration after it. Not a word is
    // changed; only where the emphasis starts and stops.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **визуальную концепцию и упаковку** для линейки кофейных леденцов. Основной задачей было создать современный и узнаваемый образ продукта, который передаёт характер и вкусовые особенности кофе.',
      },
      {
        kind: 'paragraph',
        text: 'Для линейки были разработаны две основные упаковки для вкусов **эспрессо и капучино**. Для каждого вкуса создано отдельное цветовое и визуальное решение, при этом обе упаковки объединены общей стилистикой и воспринимаются как единая продуктовая линейка.',
      },
      {
        kind: 'paragraph',
        text: 'Отдельно были разработаны упаковки в формате **flow pack** для индивидуальной упаковки кофейных леденцов. Формат был адаптирован с учётом особенностей продукта и требований к его визуальной подаче.',
      },
      {
        kind: 'paragraph',
        text: 'Также я разработала **логотип**, который стал основой визуальной идентичности линейки и объединил все элементы упаковки в единую систему.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальной концепции линейки**',
          'дизайном упаковок для вкусов **эспрессо и капучино**',
          'созданием отдельных визуальных решений для каждого вкуса',
          'разработкой **flow pack-упаковки**',
          'созданием **логотипа и фирменной графики**',
          'подготовкой упаковочных решений к дальнейшему **производству**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'В результате была создана **цельная упаковочная система**, объединяющая логотип, две основные упаковки и индивидуальные flow pack-форматы — от общей концепции до готовых решений, подготовленных для производства.',
      },
    ],
  },
  parvarda: {
    year: '2026',
    tagline: 'Парварда — дизайн упаковки для Dendy Candy',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`.
    //
    // The third paragraph's span is split per her accent list, which names
    // «восточная эстетика» and «авторские иллюстрации» separately and leaves
    // the decorative elements between them unemphasised.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: 'Для бренда **Dendy Candy** я разработала упаковочную линейку для традиционной восточной сладости **Парварда**. Проект объединил **четыре вкуса** в единую, узнаваемую коллекцию упаковок.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках проекта я разработала **четыре дизайна упаковки** для разных вкусов. Каждый вкус получил собственное цветовое решение и уникальную иллюстрацию, при этом все четыре упаковки объединены общей визуальной концепцией и воспринимаются как единая продуктовая линейка.',
      },
      {
        kind: 'paragraph',
        text: 'В основе дизайна — **восточная эстетика**, декоративные элементы и **авторские иллюстрации**, специально созданные для проекта. Все иллюстрации были отдельно отрисованы в векторе, что позволило точно адаптировать их под упаковку и подготовить к дальнейшему производству.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **визуальной концепции линейки**',
          'дизайном **четырёх упаковок**',
          'созданием уникальных **иллюстраций для каждого вкуса**',
          'разработкой цветовых решений для разных SKU',
          'отрисовкой иллюстраций в **векторе**',
          'адаптацией графики под упаковку',
          'подготовкой дизайна к **производству и печати**',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать яркую, цельную и узнаваемую линейку, которая одинаково хорошо работает **на полке магазина и в онлайн-продажах**.',
      },
      {
        kind: 'paragraph',
        text: 'Парварда от **Dendy Candy** уже представлена в российских торговых сетях, а также доступна для заказа на **Ozon и Wildberries**.',
      },
    ],
  },
  'phuket-fashion-week': {
    year: '2025',
    tagline: 'AI-визуалы для международного модного события',
    // Angela's final copy, 2026-08-15. `**…**` marks an accent — see
    // `accented()` in `ProjectHeader`. One or two per block: the event, the
    // kind of work, the scale. Never a whole sentence.
    bodySpacing: 'roomy',
    body: [
      {
        kind: 'paragraph',
        text: '**Phuket Fashion Week** — международное модное событие, объединившее российских и тайских дизайнеров, презентации новых коллекций и современные цифровые технологии.',
      },
      {
        kind: 'paragraph',
        text: 'В рамках проекта я отвечала за создание **AI-визуального контента** для оформления мероприятия — от разработки образов и персонажей до подготовки готовых сцен для экранов и социальных сетей. Главным инструментом стали **AI-аватары** и визуальные концепции, которые помогли создать единый цифровой стиль события.',
      },
      {
        kind: 'paragraph',
        text: 'Для мероприятия я разработала **девять уникальных сцен**, адаптированных под главный горизонтальный и два вертикальных экрана, расположенных в разных зонах площадки. Каждая сцена создавалась с учётом формата экрана, композиции и динамики показа.',
      },
      { kind: 'lead-in', text: 'В рамках проекта я занималась:' },
      {
        kind: 'list',
        items: [
          'разработкой **AI-аватаров**',
          'созданием **визуальной концепции** мероприятия',
          'разработкой **девяти уникальных сцен**',
          'адаптацией визуалов под **горизонтальные и вертикальные экраны**',
          'созданием **Reels для Instagram Phuket Fashion Week**',
          'подготовкой цифрового контента для разных зон мероприятия',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Главной задачей было создать современную визуальную систему, которая объединяет **моду, цифровое искусство и AI**, работает в разных форматах и усиливает впечатление от события не только в пространстве мероприятия, но и в digital-коммуникации.',
      },
    ],
  },
};

/**
 * How each section is presented, per project.
 *
 * Keyed by project slug, then by section key (the folder name with its numeric
 * prefix stripped). This is the seam that lets every project be built
 * individually: project 001 runs Обзор / Чертежи / Фото / Видео in Russian off
 * `01_Portfolio…`, project 003 runs Avatar / Video / Reels / Photos in English
 * off `01_avatar…`, and neither knows about the other.
 *
 * A section with no entry still appears — title-cased from its folder name, as
 * a gallery. Nothing has to be registered here for a folder to show up.
 */
interface SectionPresentation {
  readonly label: string;
  readonly layout: ShowcaseTabLayout;
  /** For `layout: 'rows'`. */
  readonly rowPattern?: readonly number[];
  /** Desktop column count for `grid`, `lead-grid` and `player`. */
  readonly columns?: number;
  /** For `lead-grid`: items after the lead that get a row of their own. */
  readonly featureRow?: number;
  /** Columns for that opening block. Defaults to one per item. */
  readonly featureColumns?: number;
  /** For `kind-split`: columns for the video block. */
  readonly videoColumns?: number;
  /** How pictures sit in fixed-size cells. See `ShowcaseTab['cellFit']`. */
  readonly cellFit?: 'cover' | 'contain';
  /** For `kind-split`: give every clip the same cell. */
  readonly uniformVideo?: boolean;
  /** For `grid`: trailing items that run full width. */
  readonly tailFull?: number;
  /** For `kind-split`: clips lead, stills follow. */
  readonly videoFirst?: boolean;
  /** For `kind-split`: clips run as silent wallpaper. */
  readonly ambientVideo?: boolean;
  /** See {@link ShowcaseTab.videoControls}. */
  readonly videoControls?: boolean;
  /**
   * Drop the section entirely, even though its folder has files.
   *
   * The folder is left alone — this is a display decision, not a reason to
   * move someone's originals around. Deleting the preset instead would not
   * work: an unregistered folder still appears, just with a derived label.
   */
  readonly hidden?: boolean;
  /**
   * Keep the tab even when the folder is empty.
   *
   * The default is the opposite — an empty folder is no tab, which is what lets
   * a project ship two sections and the next four without configuration. This
   * is the deliberate exception: a section that is *waiting* for files rather
   * than not having any, so the navigation stays put while it fills.
   */
  readonly keepWhenEmpty?: boolean;
  /**
   * Frames to show while a registered section is still empty.
   *
   * Only ever applied to a section with no files of its own, so the moment
   * Angela drops real pictures into the folder they replace the frames and the
   * layout does not change — the count and the aspect are chosen to match what
   * is coming, not to fill space.
   *
   * `src` picks which frame; the default is the landscape one.
   */
  readonly placeholder?: {
    readonly count: number;
    readonly src?: string;
  };
  /**
   * Per-block layout, for a nested section. Keyed by the subfolder's name.
   *
   * A block inherits the section's layout unless it is named here, so this
   * stays empty for a section whose parts all look alike.
   */
  readonly groupLayouts?: Readonly<
    Record<
      string,
      {
        readonly layout?: ShowcaseTabLayout;
        readonly columns?: number;
        readonly rowPattern?: readonly number[];
      }
    >
  >;
  /**
   * Filenames (without extension) to pull to the front, in this order.
   * Anything not listed keeps its place behind them.
   *
   * ⚠️ This is the one place a filename appears in code, and it is a
   * concession rather than a design: reordering *without renaming* leaves no
   * other lever. Renumbering the files — `01_`, `02_`, … — is still the better
   * answer, and would let this be deleted. Unlisted files continue to appear
   * automatically, so this never becomes a manifest that must be maintained.
   */
  readonly lead?: readonly string[];
  /**
   * Filenames (without extension) to push to the back, in this order.
   *
   * The mirror of {@link lead}, and it exists for the same reason: a run that
   * the filenames cannot express. Angela wanted seven of «ЕРШ»'s photographs
   * moved out of the middle and set down together at the end — the alternative
   * was writing out all twenty-nine names to say where two of them go, which
   * then breaks the first time a photograph is added.
   *
   * They land **before** any documents, so a presentation closing a section
   * stays closing it.
   */
  readonly trail?: readonly string[];
}

const PRESENTATION: Readonly<
  Record<string, Readonly<Record<string, SectionPresentation>>>
> = {
  /**
   * Project 02's seven sections, in Angela's running order.
   *
   * The order of these keys **is** the order of the tabs — `getShowcase` sorts
   * discovered sections by their position here. That is why «Видео» carries a
   * preset with nothing but a label: it needs a place in this list to sit last,
   * rather than falling to the end by accident of the folder alphabet.
   */
  tanuki: {
    /**
     * «Арт директор»: the three clips first, then 45 photographs three across.
     *
     * `lead` pins the films rather than a sort doing it — they are `01 … 03`
     * and the photographs `1 … 45`, so numerically the first three tie with the
     * first three pictures. Naming them is unambiguous: `01` is a film, `1` is
     * a photograph.
     *
     * A three-column grid then gives the films a row of their own and the
     * photographs the 3 × 15 Angela asked for, with no special case for either.
     */
    'арт директор': {
      label: 'Арт директор',
      layout: 'grid',
      columns: 3,
      lead: ['01', '02', '03'],
    },
    /**
     * «Тануки» — the restaurant brand, and **not** «Tanuki Family», which is
     * the group above it and keeps its own section.
     *
     * Registered ahead of its files: Angela's material for it sits in a folder
     * of its own outside project 02 and has not been brought across, so the tab
     * exists and holds its place while the section fills. `keepWhenEmpty` is
     * what makes that possible — without it a section with no files is no tab.
     */
    тануки: {
      label: 'Тануки',
      layout: 'gallery',
      keepWhenEmpty: true,
      /**
       * «Фото еды» is arranged row by row: 3·3·3·2·2·4·4 = 21, which is the
       * folder's 22 photographs less `010`, hidden in `projectMedia.ts`.
       *
       * The other two blocks are not listed and keep the section's own
       * justified gallery — «брендинг» is a long mixed run with no arrangement
       * asked for, and «меню» is a shelf of presentations.
       */
      groupLayouts: {
        'фото еды': { layout: 'rows', rowPattern: [3, 3, 3, 2, 2, 4, 4] },
        /**
         * «Брендинг» is three across the whole way down.
         *
         * A single entry rather than fifteen: the pattern's last value repeats
         * once it runs out, so `[3]` is "three per row, however many there
         * are" — and it stays right when a photograph is added or removed. The
         * three presentations, pushed to the end by `DOCUMENTS_LAST`, land in a
         * row of three of their own.
         */
        брендинг: { layout: 'rows', rowPattern: [3] },
        /**
         * «Меню» is four presentations, two across — `[2]` repeating gives the
         * 2 × 2 without naming the count, so removing one leaves a tidy row of
         * two rather than a pattern that no longer fits.
         */
        меню: { layout: 'rows', rowPattern: [2] },
      },
    },
    /**
     * «TANUKI FAMILY», where the order is dictated rather than derived.
     *
     * The folder holds both `6.jpeg` and `06.jpeg` — different pictures whose
     * names are numerically equal, so no comparator can separate them — and a
     * photograph named by date that Angela wants ahead of `17`, not after it.
     * `lead` is therefore the whole sequence, written out: it is the only way
     * to say an order that the filenames do not encode.
     *
     * 4 · 4 · 4 · 1 · 2 · 2 = 17 photographs, then 3 for the presentations.
     */
    'tanuki family': {
      label: 'Tanuki family',
      layout: 'rows',
      rowPattern: [4, 4, 4, 1, 2, 2, 3],
      lead: [
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '06',
        '10',
        '11',
        '12',
        '13',
        '14',
        '15',
        'photo_2026-08-03-01.49.39',
        '17',
      ],
    },
    /**
     * Angela's own arrangement of the 22 photographs, given row by row.
     *
     * 4 + 3 + 3 + 2 + 4 + 4 + 2 = 22 exactly, so the pattern is the whole
     * section and no row falls back to a repeat of the last one. It was
     * 4·3·3·2·4·4·3·2 for 25: `021 · 022 · 023` were a whole row of their own,
     * and hiding them (see `HIDDEN` in `projectMedia.ts`) removed that row
     * without moving anything else. The order is
     * `01 … 025`, which is why this section carries a `numeric` entry in
     * `projectMedia.ts` — by name it would run `01, 010, 011, 02` and the rows
     * would count the wrong pictures into the wrong places.
     *
     * The label repeats what `fallbackLabel` already produced from the folder
     * name, so the tab reads exactly as before — `SectionPresentation` requires
     * one, and inventing different wording here would be a silent rename.
     */
    каспийка: { label: 'Каспийка', layout: 'rows', rowPattern: [4, 3, 3, 2, 4, 4, 2] },
    /**
     * Angela's arrangement for «TVOЯ ПИЦЦА», row by row.
     *
     * 2 + 2 + 2 + 3 + 2 + 2 + 1 = 14, which is the numbered photographs
     * `01 … 014`. Anything after them — the presentation, and the one photo
     * named by date rather than number — falls past the end of the pattern and
     * takes a row of its own, which is what the last entry repeating gives.
     *
     * The presentation is last by `DOCUMENTS_LAST` in `projectMedia.ts`, not by
     * its name: `01.pdf` would otherwise tie with `01.jpeg` at the front.
     *
     * The label repeats what `fallbackLabel` produced from the folder name, so
     * the tab reads exactly as before.
     */
    'tvoя пицца': {
      label: 'Tvoя пицца',
      layout: 'rows',
      rowPattern: [2, 2, 2, 3, 2, 2, 1],
    },
    /**
     * «ЕРШ», row by row: 2·2·2·2·2 · 4 · 3·3·3·3·3 = 29 photographs, which is
     * `01 … 030` with `011` absent from the folder — Angela's own numbering,
     * not a gap to fill.
     *
     * The pattern stops at the photographs and its last value repeats, so the
     * three presentations that follow — last by `DOCUMENTS_LAST` — land in a
     * row of three together.
     */
    ерш: {
      label: 'Ерш',
      layout: 'rows',
      /**
       * Angela's arrangement, row by row: 2 · 4 · 3·3·3·3·3 · 4·4 = 29, which
       * is every photograph in the section. The one visible presentation falls
       * past the end and takes a row of its own.
       */
      rowPattern: [2, 4, 3, 3, 3, 3, 3, 4, 4],
      /**
       * `03 … 09` lifted out of the middle and set down together at the end,
       * then `010` after them — it was the third photograph on screen, and
       * Angela wanted it last of all, immediately before the presentation.
       *
       * `01` and `02` are untouched and stay where they were. Naming only the
       * eight that move says exactly that, and leaves the other nineteen in
       * the order the filenames already give.
       */
      trail: ['03', '04', '05', '06', '07', '08', '09', '010'],
    },
    /**
     * Two across — so the pairs are `01 02`, `03 04` … `021 022`, which is only
     * true with the `numeric` entry in `projectMedia.ts`: by name the folder
     * runs `01, 010, 011, 02` and the pairs would be nonsense.
     *
     * The label is capitalised on the tab while the folder on disk keeps its
     * lower-case name — display and filename are separate things.
     */
    коллабы: { label: 'Коллабы', layout: 'grid', columns: 2 },
    /**
     * Last, and registered only to say so.
     *
     * With no entry it would still fall to the end today, but by the accident
     * of the folder alphabet rather than by intent — and it would move the
     * moment a section were added. `gallery` is what the section already
     * resolved to without a preset, so naming it changes nothing on screen.
     */
    видео: { label: 'Видео', layout: 'gallery' },
  },
  /**
   * Project 04's three sections, in Angela's running order.
   *
   * The order of these keys is the order of the tabs, so «Статистика» leads
   * even though its folder is the only empty one and would otherwise not
   * produce a tab at all.
   *
   * Every section is `rows` three across: the material is vertical — Reels
   * clips at 720 × 1280 and phone screenshots at 9:16 — and `rows` measures
   * what it is given and gives the row that shape, rather than cropping tall
   * frames into a landscape cell.
   */
  'coming-soon-ai-commercial': {
    /**
     * The real screenshots of the Reels figures, three across: `0 1 2`,
     * `3 4 5`, `6 7 8`.
     *
     * `[3]` repeats, so the grid is three per row whatever the count — which
     * matters here, because the set has already gone from ten to nine once.
     * The frames that stood in until the screenshots arrived were `placeholder`
     * frames at 9:16; the section swapped to real files by itself when the
     * folder filled, with no layout to redo, and that path is still available
     * to any section that needs it.
     */
    статистика: {
      label: 'Статистика',
      layout: 'rows',
      rowPattern: [3],
    },
    /**
     * 15 clips, three across — five rows exactly.
     *
     * `videoControls` makes them players rather than wallpaper: the browser's
     * own bar on each one, sound available, nothing starting by itself. These
     * are Reels — made to be watched and heard — and each `<video>` keeps its
     * own state, so muting one or pausing another leaves the rest alone.
     */
    '3d pixar': {
      label: '3D Pixar',
      layout: 'rows',
      rowPattern: [3],
      videoControls: true,
    },
    /**
     * Three clips in one row, and players for the same reason.
     *
     * Angela asked for the running order `02 · 03 · 01` — positions, not
     * names: these files still carry the exporter's hashes, so there is no
     * number in them to sort by. Moving the first to the end is the whole
     * change, and naming just that one leaves the other two where they were.
     */
    ариэль: {
      label: 'Ариэль',
      layout: 'rows',
      rowPattern: [3],
      videoControls: true,
      trail: ['0687b3e555e84372b2d2f89ff4243630'],
    },
  },
  yokimi: {
    portfolio: { label: 'Обзор', layout: 'overview' },
    drawings: { label: 'Печатные файлы', layout: 'gallery' },
    photos: { label: 'Фото', layout: 'rows', rowPattern: [2, 3, 3] },
    video: { label: 'Видео', layout: 'pair' },
  },
  stoika: {
    /**
     * Mirrors project 001's shape — an introduction, then the material
     * sections — using project 009's own folder names.
     *
     * ⚠️ The brief called the second section `drawings/`; on disk it is
     * `materials/`. The label is what Angela asked for, so the tab reads
     * "Drawings" whatever the folder is called.
     */
    toys: { label: 'Обзор', layout: 'lead-grid', columns: 3, featureRow: 2 },
    materials: { label: 'Печатные файлы', layout: 'lead-grid', columns: 2 },
    // Ambient, not a player: muted, looping, no controls, and playing only
    // while on screen. `pair` is already the two-up ambient layout, so this is
    // the same two columns without the player chrome.
    videos: { label: 'Видео', layout: 'pair' },
    // Held open deliberately: the folder is empty and waiting for files.
    // Removed from the site at Angela's request. `src/projects/stoika/photos`
    // and her own folder are untouched — undo by deleting this line.
    photos: { label: 'Фото', layout: 'grid', columns: 3, hidden: true },
  },
  'chico-roco': {
    /**
     * Three sections in Angela's order. `main` leads the AI section on its own
     * row — the shared lead rule already promotes it — with the nine clips
     * three across below, silent and looping like every other ambient gallery.
     */
    ai: { label: 'AI', layout: 'lead-grid', columns: 3 },
    презентация: { label: 'Презентация', layout: 'document' },
    // Held open until the photographs arrive; no placeholder is drawn.
    // Photographs three across, then the clips two across as real players —
    // sound on, controls shown, nothing starts by itself.
    'слет аниматоров': {
      label: 'Слет аниматоров',
      layout: 'kind-split',
      columns: 3,
      videoColumns: 2,
      keepWhenEmpty: true,
    },
  },
  neoxid: {
    /**
     * Two sections. The overview runs one image per row; the drawings open
     * with a 2×2 block and continue three across.
     */
    обзор: { label: 'Обзор', layout: 'grid', columns: 2 },
    чертежи: {
      label: 'Печатные файлы',
      layout: 'grid',
      featureRow: 4,
      featureColumns: 2,
      columns: 3,
    },
  },
  'chameleon-gin': {
    /**
     * Six sections, in Angela's order. The folder names on disk differ from the
     * labels — `obzor`, `drafts`, `ai picture`, `pallet`, `photo` — so the
     * labels live here and her folders are left alone.
     *
     * Justified rows for the stills, as elsewhere in the portfolio: every
     * picture keeps its own proportions and each row ends flush. The single
     * reel uses the same ambient video layout as project 001.
     */
    obzor: { label: 'Обзор', layout: 'gallery' },
    // Two per row, collapsing to one on small screens.
    drafts: { label: 'Печатные файлы', layout: 'grid', columns: 2 },
    // One per row, full content width — `lead-grid` with nothing left over
    // after the lead is exactly that, and keeps each image's own proportions.
    'ai picture': { label: 'AI-иллюстрации', layout: 'grid', columns: 1 },
    // One image per row, each at the full content width — `01` leads, the
    // other two follow in their existing order.
    pallet: { label: 'Палета', layout: 'grid', columns: 1 },
    reels: { label: 'Reels', layout: 'pair' },
  },
  'costa-coffee': {
    /**
     * Three sections only. Two columns throughout, so the four posters fall
     * `01 | 02` and `03 | 04`, and the two arch photographs follow on the row
     * below in the same style.
     */
    photo: { label: 'Обзор', layout: 'grid', columns: 2 },
    // The PDF stays a PDF — shown in the browser's own viewer, scrollable and
    // zoomable, rather than sliced into images.
    презентация: { label: 'Презентация', layout: 'document' },
  },
  'claude-code': {
    // Sound on, controls shown, nothing plays until the visitor asks.
    main: { label: 'Видео', layout: 'player' },
  },
  soyuzmultfilm: {
    // Sound on, controls shown, nothing plays until the visitor asks — these
    // are films to watch, not wallpaper.
    video: { label: 'Видео', layout: 'player' },
    // Appears the moment a photos folder has files in it.
    photo: { label: 'Фото', layout: 'grid3' },
    photos: { label: 'Фото', layout: 'grid3' },
  },
  carazzo: {
    // The pair that used to close the section now opens it: `main_03 | main_04`
    // side by side, then `main_01` and `main_02` full width beneath. `lead`
    // does the reordering — the files are untouched — and the row pattern is
    // flipped to `2 + 1 + 1` so each picture keeps the treatment it had.
    obzor: {
      label: 'Обзор',
      layout: 'rows',
      rowPattern: [2, 1, 1],
      lead: ['main_03', 'main_04'],
    },
    // The two flow-pack sheets are wide (2000x1270) and dense with detail —
    // one at a time, full width, as in project 016.
    drafts: { label: 'Печатные файлы', layout: 'grid', columns: 1 },
  },
  parvarda: {
    // 2 + 2 + 1: two pairs, then `main_05` alone at full width. The pattern's
    // last value repeats, so any sixth image would also run full width.
    obzor: { label: 'Обзор', layout: 'rows', rowPattern: [2, 2, 1] },
    // One at a time, full content width, evenly spaced.
    drafts: { label: 'Печатные файлы', layout: 'grid', columns: 1 },
  },
  raznoye: {
    /**
     * One long editorial strip — no sections, no captions, everything mixed.
     *
     * ------------------------------------------------------------------
     * THE ORDER IS A COLOUR PROGRESSION, NOT A FILENAME SORT
     * ------------------------------------------------------------------
     * Every picture in the folder was sampled: each was drawn to a 32px canvas
     * and its mean lightness, mean saturation and saturation-weighted mean hue
     * were measured. The strip then walks from the darkest frame to its nearest
     * neighbour in that space and onward, so neighbours share a temperature and
     * the whole run drifts — dark and neutral at the top, opening out into
     * light and airy, then back down through the saturated work and closing on
     * the strongest blue. Quiet frames land between loud ones because that is
     * where the walk puts them, not because anything was grouped.
     *
     * Re-derive it by re-measuring, not by hand: the list below is an output.
     *
     * The rhythm holds 2, 3 and 4 to a row and never one, so the strip stays
     * dense; the row is justified, so sizes still vary with each picture's own
     * proportions.
     */
    main: {
      label: 'Работы',
      layout: 'editorial',
      rowPattern: [2, 3, 2, 4, 3, 2, 3, 4, 2, 3],
      lead: [
        'hgf3rwdmphnryr_ne70ll9ioxmahxy8o2rwraesytdrgs8go15a3wphsmtnc_-84_g1eua0keyc16ukpraugciqm',
        'photo_2026-08-12-12.40.08',
        'chatgpt-image-7-.-2026-.-18_16_16',
        'img_4180-2',
        'breggfast_whiteowl_posm_pallette_no-pattern',
        '5sx-ekrzqmqdxef4ktsmqaxbnp6pt9clfsixx7uqyqsrvv3yfqbhuxj9khxtmrgocgdherujwogbp7vfcuymjchz',
        '8yvgaahqtjxvuz3pglcfobkrbgu_8f-oaoudvqca2iicyfbsyf4mvrzdksbi3nvrfwqakmcj8bampe6pmzkjd_jq',
        'htzgopqrq_iaipwm5byxgtftl3bh2ti0qek08wfdvr2cdqglstppvnkmyohzdqa7vlhagvol9xrs-gawxeqes_iu',
        'c5zxhk7dyeag_a0g6ndujdrw4-nxbh377bvo5vtuxlbtyt2heukrhkeqcfpqijh_roi9u2ci2xlew3_khtqrx0af',
        '5_-_-_-',
        '2-11',
        'europe_target_post_1080x1350_02',
        'angela_lobanova_portfolio_-13',
        'angela_lobanova_portfolio_-14',
        'a5_-_var2_side_01',
        'ip9qbrlgxtpks4kcwrw3baby71hdy09-k1ury8ziqzzfhgii8uhgtbqwm-x6izmpff6dqxfajxdbstu0uvo15gk',
        'gtl54zinz3nh7rm3nnlcjxezdbqnwtysj-ubpwxmnmzt0xkki8w-oh8mvmpw8tio3reuxxwenan-afapb-qxr4sq',
        '2-4',
        'gstary0fqwtqbck5vn9vo-u-zobmo9zagi_hycfc2ulqyhxbmvxoutakggdvgac8-bn8zaou6-qxbhqxxle53e97',
        'img_1804',
        '2-7',
        'ctb1_jh-surow13zspbbkmnipiwqrdn4vffl7tj1_ozxzn7er4qtqr57otdxyrmlewv5d2pkmdviuhecap1feyyp',
        '42v_nktquqhv_sz_pjhje8lqxcgke97dfbwaf8xyzbv8czx3el2agk7nxmru-l19pfj4c10_qx1c3inkv9lh_alx',
        '2-9',
        'b76u-l2ixjdxtovfuzzkagn52mxuz3sbwzm7aoapty6hrhxylhvrlmoaputuuzesjnsx_rovft-j9bmag3df5k9v',
        '549x549_var2',
        '2-15',
        '_215-280-_-',
        'europe_target_post_1080x1350_01_var1',
        '_-_111-184mm_preview',
        '5yiunppd0mt1l96ccj2sbdcmwisz2pxifheugntnfnkycgzzkmnro256tgyngkjsxucv9vl8y9r2didav2jq1emz',
        '1znfz1nvayow8gggb3xx_h6nebrbvlt07mlfs2idvtvohrh9ct_mz2glsxjb2nr4cfq2jtdbcixlfwdev9qmbd54',
        '0d52726b-f995-43e1-8708-d10e0083e24f',
      ],
    },
  },
  'coca-cola': {
    /**
     * «Поезд», in Angela's order: `03` alone, the film, then `01 · 02`.
     *
     * `rows` rather than the `kind-split` this used to be. That layout groups
     * by kind — every still, then every clip — so a photograph *before* the
     * film and two *after* it is a sequence it cannot express at all. Rows take
     * the order they are given, and `1 · 1 · 2` is the arrangement exactly.
     *
     * `lead` supplies that order: the filenames sort `01 · 02 · 03 · _-coca…`,
     * and naming the two that move leaves the pair where it already was.
     *
     * `videoControls` keeps what `kind-split` gave the film for free — a real
     * player with controls and sound, embedded in the page, that never starts
     * by itself. Nothing opens externally.
     */
    поезд: {
      label: 'Поезд',
      layout: 'rows',
      rowPattern: [1, 1, 2],
      lead: ['03', '_-coca-cola-'],
      videoControls: true,
    },
    /**
     * `014` — the most recently uploaded file — opens the section full width,
     * then `01` full width, then everything else in pairs.
     *
     * ⚠️ Angela asked for it "first in the project". It is placed first in
     * *this section* because that is as early as it can go without moving the
     * file itself: it lives in her `дизайн` folder, and «Поезд» is built from
     * `поезд`. Moving it into `поезд` is her call, not mine.
     */
    дизайн: {
      label: 'Дизайн',
      layout: 'rows',
      lead: ['014'],
      rowPattern: [1, 1, 2, 2, 2, 2, 2, 2],
    },
  },
  'abrau-mix': {
    /**
     * Keys are the folder names on disk, lower-cased; labels are what Angela
     * asked to see.
     *
     * Strict 2×2 throughout: one shared cell box per section, so every picture
     * in it is the same size. `contain` rather than the grid's usual `cover` —
     * these are a mix of die-line drawings and bottle renders, and their
     * proportions differ, so filling the shared box would crop the odd one out.
     */
    'абрау микс': {
      label: 'Абрау Микс',
      layout: 'grid',
      columns: 2,
      cellFit: 'contain',
    },
    // The first four in the 2×2, the fifth full width beneath it at its own
    // proportions — a closing statement rather than a grid cell.
    коньяк: {
      label: 'Коньяк',
      layout: 'grid',
      columns: 2,
      cellFit: 'contain',
      tailFull: 1,
    },
    водка: { label: 'Водка', layout: 'grid', columns: 2, cellFit: 'contain' },
  },
  'coming-soon-packaging-design': {
    /**
     * A three-column grid of real players.
     *
     * `kind-split` is the layout that gives clips their own column count and
     * `mode="player"` — native controls, sound, and nothing starting on its
     * own. The section holds only videos, so the stills half of the split
     * simply does not render.
     */
    main: {
      label: 'Видео',
      layout: 'kind-split',
      videoColumns: 3,
      uniformVideo: true,
      // Angela asked for positions 3 and 5 to trade places. `lead` pins the
      // opening five in the order she wants; everything from `006` on keeps
      // the filename order it already had.
      lead: ['001', '002', '005', '004', '003'],
    },
  },
  'vmlyr-commerce': {
    // Registered in Angela's order, which is what the tabs follow. The four
    // decks stay PDFs, shown in the document viewer rather than sliced up.
    // One slide per row, full width. `rows` rather than a one-column `grid`:
    // a row's box is the aspect of the pictures *in it*, so a single slide gets
    // its own proportions exactly and `object-contain` has nothing to
    // letterbox. A grid would impose one shared box on all ten.
    'разные бренды': {
      label: 'Разные бренды',
      layout: 'rows',
      rowPattern: [1],
    },
    'конфета доброты': { label: 'Конфеты доброты', layout: 'document' },
    tiswell: { label: 'Тисвелл', layout: 'document' },
    'kristal park': { label: 'Кристалл Парк', layout: 'document' },
    gotek: { label: 'Готек', layout: 'document' },
  },
  'monstro-mix': {
    // 2 + 1: the two box visuals as a pair, then the wide one full width.
    obzor: { label: 'Обзор', layout: 'rows', rowPattern: [2, 1] },
    // 1 + 3: photo 01 full width, then the remaining six three-up over two
    // rows. The pattern's last value repeats, so further photos keep to threes.
    drafts: { label: 'Печатные файлы', layout: 'rows', rowPattern: [1, 3] },
  },
  'fluffy-bites': {
    // From `13_FB`. Layouts unchanged — Angela replaced the files in these two
    // folders, not the way they are arranged.
    // A strict 2 x 2: one shared cell box, so all four are the same width and
    // the same height. `contain` rather than the grid's usual `cover` — the
    // four key visuals are close but not identical in proportion, and cover
    // would shave the sides off the widest of them.
    obzor: { label: 'Обзор', layout: 'grid', columns: 2, cellFit: 'contain' },
    drafts: { label: 'Печатные файлы', layout: 'grid', columns: 2 },
    // The two photographs, side by side.
    photo: { label: 'Фото', layout: 'pair' },
  },
  'phuket-fashion-week': {
    // ⚠️ `01_avatar` holds 18 videos and `03_reels` holds 4 stills — the
    // opposite of how the brief described them. The layouts below follow what
    // is actually in the folders; every gallery renders per file kind, so a
    // video in `avatar` plays and a still in `reels` shows, either way.
    // 9 portraits three-up, then 9 ultra-wide landscapes full width. Split by
    // measured shape, not by count — see the note in `MediaGallery`.
    avatar: { label: 'Аватары', layout: 'orientation' },
    video: {
      label: 'Видео',
      layout: 'pair',
      // Angela asked for the sixth clip to run second.
      lead: ['328339818fd442c5af76c0b8635461a1', 'persona-video'],
    },
    photo: { label: 'Фото', layout: 'grid3' },
  },
};

/**
 * Russian names for the folder names that recur across projects.
 *
 * The site is in Russian, so a section is too — including one nobody has
 * registered above. A folder dropped in as `photos` or `packaging` gets its
 * Russian tab without an edit here or anywhere else, which is the same promise
 * the rest of the discovery layer makes: put files in a folder, get a section.
 *
 * Keyed on the normalised folder name — lower-case, numeric prefix already
 * stripped by `projectMedia`.
 */
const SECTION_LABELS_RU: Readonly<Record<string, string>> = {
  overview: 'Обзор',
  obzor: 'Обзор',
  main: 'Обзор',
  portfolio: 'Обзор',
  photo: 'Фото',
  photos: 'Фото',
  foto: 'Фото',
  video: 'Видео',
  videos: 'Видео',
  drawings: 'Печатные файлы',
  drafts: 'Печатные файлы',
  blueprints: 'Печатные файлы',
  print: 'Печатные файлы',
  sketches: 'Эскизы',
  sketch: 'Эскизы',
  concepts: 'Концепты',
  concept: 'Концепты',
  process: 'Процесс',
  packaging: 'Упаковка',
  package: 'Упаковка',
  presentation: 'Презентация',
  branding: 'Брендинг',
  brand: 'Брендинг',
  mockups: 'Мокапы',
  mockup: 'Мокапы',
  posters: 'Постеры',
  characters: 'Персонажи',
  toys: 'Игрушки',
  materials: 'Материалы',
  posm: 'POSM',
  avatar: 'Аватары',
  avatars: 'Аватары',
  pallet: 'Палета',
  display: 'Дисплей',
  models: '3D-модели',
  render: 'Рендеры',
  renders: 'Рендеры',
  illustrations: 'Иллюстрации',
  logo: 'Логотип',
  animation: 'Анимация',
  ads: 'Реклама',
  posts: 'Публикации',
};

/**
 * The tab name for a section with no entry above.
 *
 * A known folder name is translated; anything else is title-cased as written,
 * because an unrecognised name is more likely to be Angela's own Russian folder
 * («Слет аниматоров») than an English word waiting to be guessed at.
 */
function fallbackLabel(key: string): string {
  return SECTION_LABELS_RU[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

/* -------------------------------------------------------------------------- */
/* Assembly                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Builds a project's showcase from its folders.
 *
 * A folder with no files produces no tab — an empty folder is not an empty tab,
 * it is silence. That is what lets one project run four sections and the next
 * two, without either being configured.
 *
 * The first section falls back to the project's own hero artwork when it has no
 * folder at all, so every project opens to something rather than a blank panel.
 */
/**
 * The year to print for a project.
 *
 * Authored copy wins — several projects ran across two years («2022–2024»),
 * which no numeric field can carry. Exported because the Projects Gallery
 * prints the same year on its cards and must not derive it differently.
 */
export function getProjectYear(project: Project): string {
  const copy = COPY[project.slug];
  return copy?.year ?? (project.year === undefined ? '—' : String(project.year));
}

/**
 * Sections a project shows before its real folders exist.
 *
 * ⚠️ **Scaffolding.** Project 02's media was cleared while its categories are
 * being decided, and a project with no sections at all opens to its own cover —
 * which says nothing about the shape the page will take. These three stand in
 * for the real categories so the page is the same page every other project
 * gets: same tabs, same panel, same choreography, same transitions.
 *
 * Each carries the placeholder frame rather than photographs. Nothing here is
 * real content, and every label says so.
 *
 * Removing a slug from this map is all it takes to hand the project back to its
 * folders — the sections then come from disk like everywhere else.
 */
const PLACEHOLDER_SECTIONS: Readonly<Record<string, readonly string[]>> = {
  tanuki: ['коллабы', 'категория 02', 'категория 03'],
};

/** How many placeholder frames a scaffolded category shows. */
const PLACEHOLDER_ITEMS_PER_SECTION = 6;

function placeholderSections(slug: string): readonly MediaSection[] {
  return (PLACEHOLDER_SECTIONS[slug] ?? []).map((key) => ({
    key,
    folder: key,
    items: Array.from({ length: PLACEHOLDER_ITEMS_PER_SECTION }, (_unused, item) => ({
      src: PLACEHOLDER_IMAGE_SRC,
      name: `${key}-${String(item + 1).padStart(2, '0')}`,
      kind: 'image' as const,
    })),
  }));
}

export function getShowcase(project: Project, index: number): ProjectShowcase {
  const discovered = getProjectMedia(project.slug);
  // Real folders always win; the scaffolding only fills a project that has
  // none, so dropping files in replaces it without a code change.
  const sections = discovered.length > 0 ? discovered : placeholderSections(project.slug);
  const copy = COPY[project.slug];
  const presentation = PRESENTATION[project.slug] ?? {};

  /**
   * Registered sections lead, in the order written above; anything discovered
   * but unregistered follows. Folder names alone cannot express the order when
   * they are unnumbered — project 009's sort `materials / photos / toys /
   * videos` alphabetically, which is not the running order.
   */
  const registered = Object.keys(presentation);

  /** Registered-but-empty sections that asked to stay. */
  const found = new Set(sections.map((section) => section.key));
  const held = registered
    .filter((key) => presentation[key]?.keepWhenEmpty === true && !found.has(key))
    .map((key): MediaSection => {
      // Frames only while the folder is empty — see `placeholder`. Real files
      // are discovered above and never reach this branch.
      const frames = presentation[key]?.placeholder;
      return {
        key,
        folder: key,
        items:
          frames === undefined
            ? []
            : Array.from({ length: frames.count }, (_unused, index) => ({
                /**
                 * The frame is one file, but each item needs its own `src`.
                 *
                 * The gallery keys its cells by `src`, and six identical ones
                 * gave React six duplicate keys: it could not tell the cells
                 * apart, and switching tabs left stale frames behind inside the
                 * *next* section's grid. The query makes each URL distinct
                 * while still fetching the same asset once.
                 */
                src: `${frames.src ?? PLACEHOLDER_IMAGE_SRC}?frame=${String(index + 1)}`,
                name: `${key}-${String(index + 1).padStart(2, '0')}`,
                kind: 'image' as const,
              })),
      };
    });

  const ordered = [...sections, ...held]
    .filter((section) => presentation[section.key]?.hidden !== true)
    .sort((a, b) => {
      const ia = registered.indexOf(a.key);
      const ib = registered.indexOf(b.key);
      return (ia === -1 ? registered.length : ia) - (ib === -1 ? registered.length : ib);
    });

  const tabs: ShowcaseTab[] = ordered.map((section, position) => {
    const preset = presentation[section.key];

    // Listed files first, in the order given; everything else keeps its place.
    const lead = preset?.lead;
    const led =
      lead === undefined
        ? section.items
        : [
            ...lead
              .map((name) => section.items.find((item) => item.name === name))
              .filter((item) => item !== undefined),
            ...section.items.filter((item) => !lead.includes(item.name)),
          ];

    /**
     * Then the other end: listed files moved to the back, in the order given,
     * and set down *before* the first document so a presentation that closes
     * the section keeps closing it. Everything unlisted holds its place.
     */
    const trail = preset?.trail;
    let items = led;
    if (trail !== undefined) {
      /**
       * Matched by identity, not by name, and pictures only.
       *
       * «ЕРШ» holds both `03.jpeg` and `03.pdf`, and a `MediaItem`'s name is
       * the filename without its extension — so both are called `03`. Filtering
       * the remainder by name removed the presentation along with the
       * photograph, and it vanished from the section entirely. Holding the
       * moved items themselves cannot confuse two files again.
       */
      const trailed = trail
        .map((name) => led.find((item) => item.kind !== 'document' && item.name === name))
        .filter((item) => item !== undefined);
      const moved = new Set(trailed);
      const rest = led.filter((item) => !moved.has(item));
      const firstDocument = rest.findIndex((item) => item.kind === 'document');
      items =
        firstDocument === -1
          ? [...rest, ...trailed]
          : [...rest.slice(0, firstDocument), ...trailed, ...rest.slice(firstDocument)];
    }

    return {
      id: section.key,
      label: preset?.label ?? fallbackLabel(section.key),
      // Without a preset the first section introduces the project and the rest
      // are galleries — a sensible shape for a folder nobody has styled yet.
      layout: preset?.layout ?? (position === 0 ? 'overview' : 'gallery'),
      rowPattern: preset?.rowPattern,
      columns: preset?.columns,
      featureRow: preset?.featureRow,
      featureColumns: preset?.featureColumns,
      videoColumns: preset?.videoColumns,
      cellFit: preset?.cellFit,
      uniformVideo: preset?.uniformVideo,
      tailFull: preset?.tailFull,
      videoFirst: preset?.videoFirst,
      ambientVideo: preset?.ambientVideo,
      videoControls: preset?.videoControls,
      /**
       * Present only for a nested section. The label comes from the folder
       * name through the same `fallbackLabel` the tabs use, so «фото еды»
       * reads «Фото еды» with nothing written down twice.
       */
      ...(section.groups && {
        groups: section.groups.map((group) => ({
          id: group.key,
          label: fallbackLabel(group.key),
          items: group.items,
          ...preset?.groupLayouts?.[group.key],
        })),
      }),
      items,
    };
  });

  if (tabs.length === 0) {
    tabs.push({
      id: 'overview',
      label: 'Обзор',
      layout: 'overview',
      items: [{ src: project.heroImage.src, name: project.slug, kind: 'image' }],
    });
  }

  return {
    projectSlug: project.slug,
    number: String(index + 1).padStart(2, '0'),
    year: getProjectYear(project),
    // Falls back to the project's own record — the same words the carousel
    // shows — rather than inventing copy for a project not written up yet.
    tagline: copy?.tagline ?? project.subtitle,
    body:
      copy?.body ??
      (project.descriptionLines ?? []).map((text) => ({
        kind: 'paragraph' as const,
        text,
      })),
    ...(copy?.bodySpacing && { bodySpacing: copy.bodySpacing }),
    ...(copy?.link && { link: copy.link }),
    tabs,
  };
}
