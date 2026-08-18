/**
 * The project collection — the single source of truth for all portfolio work.
 *
 * No component may hold project copy, media paths or colours of its own.
 * Read from here (or from `@/data/queries`) instead.
 *
 * ---------------------------------------------------------------------------
 * STATUS: PLACEHOLDER CONTENT
 * ---------------------------------------------------------------------------
 * The 12 titles, client names and category assignments come from Angela's list.
 * Everything else — imagery, copy, year, accent colour, role, technologies — is
 * scaffolding from `./placeholders`. No case-study narrative, award or metric
 * has been invented: `achievements` is empty on every project.
 *
 * Adding a project: append an entry to `PROJECT_ENTRIES`. Display order comes
 * from array position, so there is no `order` field to maintain by hand.
 */

import type { Project, ProjectInput } from '@/types';

import { CATEGORIES } from './categories';
import { CLIENTS } from './clients';
import {
  PLACEHOLDER_ACCENT,
  PLACEHOLDER_ROLE,
  PLACEHOLDER_YEAR,
  placeholderGallery,
  placeholderHeroImage,
  placeholderLongDescription,
  placeholderShortDescription,
} from './placeholders';
import { PLACEHOLDER_TECHNOLOGIES } from './technologies';

/**
 * The fields that are genuinely known per project. Everything else is filled in
 * by {@link buildProject} so the twelve entries below stay readable and no
 * placeholder value is written out twelve times.
 */
interface ProjectSeed {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: Project['category'];
  readonly client: Project['client'];
  readonly featured: boolean;
  /**
   * Defaults to `'published'`. Set `'draft'` to keep an entry in the data but
   * out of every public surface — `publishedProjects` filters on it, so a draft
   * cannot reach the Projects Gallery by accident.
   */
  readonly status?: Project['status'];
  /**
   * Real artwork, where it exists. Omitted seeds fall back to the placeholder
   * frame, so the two can coexist while the library is filled in.
   */
  readonly heroImage?: Project['heroImage'];
  /** Authored description lines, where real copy exists. */
  readonly descriptionLines?: Project['descriptionLines'];
  /** Name for the large preview card, when it differs from the title. */
  readonly previewTitle?: Project['previewTitle'];
}

/**
 * Expands a seed into a complete, type-checked `ProjectInput`.
 *
 * Every placeholder default lives here exactly once — replacing a whole class of
 * placeholder content later is a single edit rather than twelve.
 */
function buildProject(seed: ProjectSeed): ProjectInput {
  return {
    id: seed.id,
    slug: seed.slug,
    title: seed.title,
    subtitle: seed.subtitle,
    status: seed.status ?? 'published',
    category: seed.category,
    client: seed.client,
    year: PLACEHOLDER_YEAR,
    role: PLACEHOLDER_ROLE,
    featured: seed.featured,
    heroImage: seed.heroImage ?? placeholderHeroImage(seed.title),
    accentColor: PLACEHOLDER_ACCENT,
    shortDescription: placeholderShortDescription(seed.title),
    descriptionLines: seed.descriptionLines,
    previewTitle: seed.previewTitle,
    longDescription: placeholderLongDescription(seed.title),
    technologies: PLACEHOLDER_TECHNOLOGIES,
    gallery: placeholderGallery(seed.slug, seed.title),
    // Intentionally empty. Real awards and figures only — never plausible
    // fiction. The `Achievement` shape is ready when they arrive:
    //   { id: 'awwwards-sotd', label: 'Awwwards — Site of the Day', value: '2025' }
    achievements: [],
  };
}

/**
 * Assigns `order` from array position and returns the frozen collection.
 *
 * Deriving order removes duplicate and skipped numbers as a possible bug.
 */
function defineProjects(seeds: readonly ProjectSeed[]): readonly Project[] {
  return Object.freeze(
    seeds.map((seed, index) => ({
      ...buildProject(seed),
      order: index + 1,
    })),
  );
}

/**
 * The twelve projects, in display order.
 *
 * `featured` is a placeholder selection of four — Angela to confirm which work
 * should lead the Home page.
 */
const PROJECT_SEEDS: readonly ProjectSeed[] = [
  {
    id: 'p01',
    slug: 'dream-parasites',
    title: 'Dream Parasites',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.aiFilm,
    client: CLIENTS.unconfirmed,
    featured: true,
  },
  {
    id: 'p02',
    slug: 'phuket-fashion-week',
    title: 'Phuket FW',
    subtitle: 'AI-визуалы',
    category: CATEGORIES.fashion,
    client: CLIENTS.phuketFashionWeek,
    featured: true,
    heroImage: {
      src: '/projects/phuket-fashion-week.webp',
      alt: "Phuket Fashion Week '25 key visual",
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'AI-визуалы для модного события.',
      'Цифровые аватары и концепты.',
      'Контент для международного показа.',
    ],
  },
  {
    id: 'p03',
    slug: 'soyuzmultfilm',
    title: 'Союзмультфильм',
    // Poster only. The opened project keeps the studio's full name.
    previewTitle: 'СМФ',
    subtitle: 'AI-видео и генеративный контент',
    category: CATEGORIES.aiFilm,
    client: CLIENTS.soyuzmultfilm,
    featured: true,
    // The artwork was already in the library under the `coming-soon-motion-design`
    // placeholder, which occupied this slot in the carousel. It is the
    // Союзмультфильм key visual, so it belongs to this record.
    heroImage: {
      src: '/projects/project-06.webp',
      alt: 'Союзмультфильм — AI-видео',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Создание видео для конкурса',
      '«Ну, ИИ, погоди!»',
      'Моя работа вошла в шорт-лист конкурса',
    ],
  },
  {
    id: 'p04',
    slug: 'x5-retail-group',
    title: 'X5 Retail Group',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.advertising,
    client: CLIENTS.x5RetailGroup,
    featured: false,
  },
  {
    id: 'p05',
    slug: 'tanuki',
    title: 'Tanuki Family',
    subtitle: 'Арт-директор',
    category: CATEGORIES.advertising,
    client: CLIENTS.tanuki,
    featured: false,
    heroImage: {
      src: '/projects/tanuki.webp',
      alt: 'Тануки key visual — salmon nigiri with caviar',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Руководство дизайн-командой.',
      'Рекламные кампании и брендинг.',
      'Развитие визуального стиля.',
    ],
  },
  {
    id: 'p06',
    slug: 'abrau-durso',
    title: 'Abrau-Durso',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.advertising,
    client: CLIENTS.abrauDurso,
    featured: false,
  },
  {
    // ⚠️ From `13_FB`; cover from `main_images/project_013.png`. Artwork,
    // sections, subtitle and description are Angela's; the year is still the
    // placeholder this record was created with.
    id: 'p07',
    slug: 'fluffy-bites',
    title: 'Fluffy Bites',
    subtitle: 'Разработка дизайна упаковок,\nперсонажей и логотипа',
    descriptionLines: [
      'Создание визуальной концепции линейки',
      'Разработка уникальных образов для продукции',
      'Формирование целостной айдентики бренда',
    ],
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/fluffy-bites.webp',
      alt: 'Fluffy Bites — карамель',
      width: 939,
      height: 1080,
    },
  },
  {
    // ⚠️ Cover from `main_images/project_020.png`. Subtitle and year are still
    // the placeholders this record was created with.
    id: 'p08',
    slug: 'coca-cola',
    title: 'Coca-Cola',
    subtitle: 'Ведущий дизайнер в Coca-Cola\n2019–2021',
    descriptionLines: [
      'Разработка 3D-моделей дисплеев',
      'Полиграфия и POSM-материалы',
      'Презентации и визуальные концепции',
    ],
    category: CATEGORIES.advertising,
    client: CLIENTS.cocaCola,
    featured: true,
    heroImage: {
      src: '/projects/coca-cola.webp',
      alt: 'Coca-Cola — новогодний паровоз, торговое оборудование',
      width: 939,
      height: 1080,
    },
  },
  {
    id: 'p09',
    slug: 'candy-of-kindness',
    title: 'Candy of Kindness',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
  },
  {
    id: 'p10',
    slug: 'electrons',
    title: 'Electrons',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.aiFilm,
    client: CLIENTS.unconfirmed,
    featured: false,
  },
  {
    id: 'p11',
    slug: 'instagram-ai-content',
    title: 'Instagram AI Content',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.socialContent,
    client: CLIENTS.unconfirmed,
    featured: false,
  },
  {
    // Angela's own title and line, 2026-08-15 — this is no longer a
    // placeholder. The slug stays `coming-soon-ai-commercial`: it is the
    // project's identity in the data, the route and the media folder, and
    // renaming it would move all three for no gain.
    id: 'p14',
    slug: 'coming-soon-ai-commercial',
    title: '3D Pixar Reels',
    subtitle: 'Создаю AI-видео в стиле 3D Pixar.',
    category: CATEGORIES.advertising,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-04.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    // Angela's own three lines, 2026-08-15, replacing the placeholder copy.
    descriptionLines: [
      'AI-видео в стиле 3D Pixar',
      'Создаю визуальные истории с помощью нейросетей',
      'Ролики набирают миллионы просмотров',
    ],
  },
  {
    id: 'p28',
    slug: 'chico-roco',
    title: 'Конкурс',
    subtitle: 'Вселенная Dream Parasites',
    category: CATEGORIES.aiFilm,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-05.webp',
      alt: 'Конкурс — вселенная Dream Parasites',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'AI-визуалы и презентация проекта',
      'Разработка концептов арт-тойз',
      'в рамках конкурса Super Toys',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see note above.
    id: 'p15',
    slug: 'coming-soon-product-design',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Product Design',
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-05.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Product visualization and branding.',
      '3D concepts and packaging.',
      'Placeholder project.',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see note above.
    id: 'p16',
    slug: 'coming-soon-motion-design',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Motion Design',
    category: CATEGORIES.aiFilm,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-06.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'AI animation and motion graphics.',
      'Concept development.',
      'Placeholder project.',
    ],
  },
  {
    id: 'p23',
    slug: 'claude-code',
    title: 'Claude Code',
    // ⚠️ Derived from Angela's own copy — she supplied a description but no
    // subtitle. Replace if she wants different wording in the carousel.
    subtitle: 'Разработка с помощью AI',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-07.webp',
      alt: 'Claude Code — разработка с помощью AI',
      width: 939,
      height: 1080,
    },
    descriptionLines: ['Сайты, интерфейсы и AI-видео.', 'Разработка с Claude Code.'],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — no longer in the carousel; slot 07 is now the
    // real Claude Code project. Kept in case it is wanted elsewhere.
    id: 'p17',
    slug: 'coming-soon-brand-identity',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Brand Identity',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-07.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Brand identity and visual systems.',
      'Creative direction.',
      'Placeholder project.',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see note above.
    id: 'p18',
    slug: 'coming-soon-packaging-design',
    title: 'AI-видео для разных брендов на заказ',
    // Poster only. The opened project keeps the full name.
    previewTitle: 'AI Video',
    subtitle: 'Генерация видео с помощью нейросетей\nдля различных брендов',
    descriptionLines: [
      'Использование различных моделей',
      'нейросетей для генерации',
      'фото и видеоконтента',
    ],
    category: CATEGORIES.aiFilm,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-08.webp',
      alt: 'AI-видео для брендов',
      width: 939,
      height: 1080,
    },
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see note above.
    id: 'p19',
    slug: 'coming-soon-ai-campaign',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'AI Campaign',
    category: CATEGORIES.advertising,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-09.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'AI-generated advertising campaign.',
      'Creative concepts and visuals.',
      'Placeholder project.',
    ],
  },
  {
    id: 'p26',
    slug: 'chameleon-gin',
    title: 'Джин',
    subtitle: 'Упаковка, POSM и рекламные материалы',
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-10.webp',
      alt: 'Джин — рекламная кампания',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Фирменный стиль и упаковка',
      'Реклама и дизайн-концепции',
      'Макеты и подготовка к печати',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see note above. Angela supplied the artwork but
    // no copy, so the subtitle is the wordmark legible in the image itself and
    // nothing further is asserted: no client relationship, no scope, no date.
    id: 'p20',
    slug: 'coming-soon-chameleon-gin',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Abrau Chameleon',
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-10.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: ['Project details to follow.', 'Placeholder project.'],
  },
  {
    id: 'p25',
    slug: 'costa-coffee',
    title: 'Costa Coffee',
    subtitle: 'Дизайн постеров, персонажей\nи POSM-материалов',
    category: CATEGORIES.advertising,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-11.webp',
      alt: 'Costa Coffee — рекламная кампания',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Создание визуальных материалов',
      'Разработка концепций и ключевых элементов',
      'Разработка персонажей и образов',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — no longer in the carousel; slot 11 is now the
    // real Costa Coffee project. Kept in case it is wanted elsewhere.
    id: 'p21',
    slug: 'coming-soon-costa',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Costa',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-11.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: ['Project details to follow.', 'Placeholder project.'],
  },
  {
    id: 'p24',
    slug: 'stoika',
    title: 'Аниме стойка',
    subtitle: 'Промышленный дизайн для розницы',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-09.webp',
      alt: 'Аниме стойка — торговое оборудование',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Игрушки, чертежи и торговая стойка',
      'Единый визуальный стиль коллекции',
      'Дизайн, разработка и производство',
    ],
  },
  {
    id: 'p27',
    slug: 'neoxid',
    title: 'Oxide',
    subtitle: 'Разработка 3D-моделей и дизайна электронных сигарет',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-12.webp',
      alt: 'Оксид — электронные сигареты',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Дизайн двух линеек электронных сигарет',
      'Концепция шоу-боксов и упаковочных решений',
      '3D-моделирование и визуализация продукта',
    ],
  },
  {
    // ⚠️ PLACEHOLDER PROJECT — see the note on p20.
    id: 'p22',
    slug: 'coming-soon-exide',
    status: 'draft',
    title: 'Coming Soon',
    subtitle: 'Exide',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/project-12.webp',
      alt: 'Placeholder project artwork',
      width: 939,
      height: 1080,
    },
    descriptionLines: ['Project details to follow.', 'Placeholder project.'],
  },
  {
    // ⚠️ Added from supplied artwork. The title is transcribed from the image
    // itself ("ЙОКИМИ"); category and client are inferences — confirm both.
    id: 'p13',
    slug: 'yokimi',
    title: 'Йокими',
    subtitle: 'Пятерочка',
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: true,
    heroImage: {
      src: '/projects/yokimi.webp',
      alt: 'Йокими key visual — plush character keyring',
      width: 939,
      height: 1080,
    },
    descriptionLines: [
      'Разработка игрушек и упаковки.',
      'Дизайн торгового оборудования.',
      'Рекламные материалы и 3D-визуализации.',
    ],
  },
  /* ------------------------------------------------------------------------
   * Imported 2026-08-07 from `main_images/`.
   *
   * ⚠️ Titles are transcribed from the artwork itself. Subtitle, client, year
   * and copy are the standard placeholders — nothing has been invented about
   * these projects, and every one of them still needs Angela's words. The
   * covers are her files, byte for byte.
   * --------------------------------------------------------------------- */
  {
    id: 'p29',
    slug: 'carazzo',
    title: 'Carazzo',
    subtitle: 'Дизайн упаковки\nкофейных леденцов',
    descriptionLines: [
      'Разработка визуальной концепции кофейной линейки',
      'Дизайн упаковки и фирменной графики',
      'Создание 3D-визуализаций готового продукта',
    ],
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/carazzo.webp',
      alt: 'Carazzo Cappuccino — упаковка конфет',
      width: 939,
      height: 1080,
    },
  },
  {
    id: 'p30',
    slug: 'abrau-mix',
    title: 'Абрау',
    subtitle: 'Разработка полиграфии\nи POSM-материалов',
    descriptionLines: [
      'Визуальные решения для брендов',
      'Макеты и подготовка к печати',
      'Различные форматы и носители',
    ],
    category: CATEGORIES.branding,
    client: CLIENTS.abrauDurso,
    featured: false,
    heroImage: {
      src: '/projects/abrau-mix.webp',
      alt: 'Abrau Mix — паллетная выкладка',
      width: 939,
      height: 1080,
    },
  },
  {
    id: 'p31',
    slug: 'parvarda',
    title: 'Парварда',
    subtitle: 'Дизайн упаковки для Dendy Candy',
    descriptionLines: [
      'Разработка линейки упаковок для разных вкусов',
      'Создание оригинальных иллюстраций',
      'Подготовка дизайна к производству и печати',
    ],
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/parvarda.webp',
      alt: 'Парварда — упаковка восточной сладости',
      width: 939,
      height: 1080,
    },
  },
  {
    id: 'p33',
    slug: 'monstro-mix',
    title: 'Monstro Движ',
    subtitle: 'Дизайн упаковки и карточек для игры',
    descriptionLines: [
      'Визуальная концепция игры',
      'Пять персонажей в MidJourney',
      'Дизайн для производства',
    ],
    category: CATEGORIES.packaging,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/monstro-mix.webp',
      alt: 'Monstro Движ — упаковка настольной игры',
      width: 939,
      height: 1080,
    },
  },
  {
    // ⚠️ The slug predates the rename to «Презентации» and is the project's
    // route, so it is left alone — renaming it would break every existing link
    // and the media folder it is keyed to.
    id: 'p34',
    slug: 'vmlyr-commerce',
    title: 'Презентации',
    // Authored break: «для» starts the second line. Honoured by the
    // `whitespace-pre-line` on the information column's subtitle.
    subtitle: 'Разные презентации\nдля разных брендов',
    descriptionLines: [
      'Стратегия, структура и визуальная концепция',
      'Разработка дизайна и оформление слайдов',
      'Материалы для переговоров и выставок',
    ],
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    heroImage: {
      src: '/projects/vmlyr-commerce.webp',
      alt: 'Презентации — работы для разных брендов',
      width: 939,
      height: 1080,
    },
  },
  {
    // Project 20, opened 2026-08-12. Cover from `main_images/0021.png`. Its
    // gallery is one long editorial strip — mixed sizes, sequenced by colour
    // rather than by filename — see the `editorial` layout in `showcase.ts`.
    id: 'p35',
    slug: 'raznoye',
    title: 'Разные проекты',
    subtitle: 'Разнообразие задач и форматов',
    heroImage: {
      src: '/projects/raznoye.webp',
      alt: 'Разные проекты — графический дизайн',
      width: 1024,
      height: 1536,
    },
    category: CATEGORIES.branding,
    client: CLIENTS.unconfirmed,
    featured: false,
    descriptionLines: [
      'Разные направления графического дизайна',
      'Визуальные решения для брендов и проектов',
      'Полиграфия, digital и рекламные материалы',
    ],
  },
  {
    id: 'p12',
    slug: 'abrau-durso-additional',
    title: 'Additional Abrau-Durso Projects',
    subtitle: 'Subtitle to be confirmed',
    category: CATEGORIES.advertising,
    client: CLIENTS.abrauDurso,
    featured: false,
  },
];

/**
 * All projects, including any that are not published.
 *
 * Public surfaces should read `publishedProjects` from `@/data/queries` instead,
 * so draft and archived work is filtered out in exactly one place.
 */
export const PROJECTS: readonly Project[] = defineProjects(PROJECT_SEEDS);
