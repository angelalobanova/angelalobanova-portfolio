/**
 * Public surface of the type layer. Import from `@/types`, not from the
 * individual modules, so file moves stay invisible to consumers.
 */

export type { CaseStudyBlock, ContentEntry, ContentStatus, Seo } from './content';
export type {
  IntroBehaviour,
  IntroConfig,
  IntroFadeStrategy,
  IntroLogoPlacement,
  IntroPhase,
  IntroTimings,
  Rect,
} from './intro';
export type {
  AudioAsset,
  AudioSource,
  GalleryImage,
  GalleryItem,
  GalleryVideo,
  ImageAsset,
  ImageSource,
  VideoAsset,
  VideoSource,
} from './media';
export type {
  ContactIcon,
  ContactLink,
  NavLink,
  SocialLink,
  StatCard,
} from './navigation';
export type {
  Achievement,
  HexColor,
  Project,
  ProjectInput,
  ProjectSortKey,
} from './project';
export type {
  ResumeChapter,
  ResumeHeadline,
  ResumeRole,
  ResumeSkillGroup,
} from './resume';
export type {
  ProjectShowcase,
  ShowcaseBlock,
  ShowcaseGroup,
  ShowcaseTab,
  ShowcaseTabLayout,
} from './showcase';
export type { Category, Client, Technology, TechnologyKind } from './taxonomy';
